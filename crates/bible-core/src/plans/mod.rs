use crate::canon;
use base64::{Engine, engine::general_purpose::URL_SAFE_NO_PAD};
use chrono::{Datelike, Days, NaiveDate};
use std::collections::HashSet;

mod model;
pub use model::*;

fn date(value: &str) -> Result<NaiveDate, String> {
    let date =
        NaiveDate::parse_from_str(value, "%Y-%m-%d").map_err(|_| "Use a valid YYYY-MM-DD date")?;
    if value.len() != 10
        || date.format("%Y-%m-%d").to_string() != value
        || !(1..=9999).contains(&date.year())
    {
        return Err("Use a valid YYYY-MM-DD date".into());
    }
    Ok(date)
}

fn next_date(value: NaiveDate) -> Result<NaiveDate, String> {
    value
        .checked_add_days(Days::new(1))
        .filter(|date| date.year() <= 9999)
        .ok_or_else(|| "The reading schedule exceeds the supported calendar".into())
}

fn weekdays(days: u8) -> &'static [u8] {
    match days {
        1 => &[0],
        2 => &[0, 3],
        3 => &[0, 2, 4],
        4 => &[0, 1, 3, 4],
        5 => &[0, 1, 2, 3, 4],
        6 => &[0, 1, 2, 3, 4, 5],
        7 => &[0, 1, 2, 3, 4, 5, 6],
        _ => &[],
    }
}

impl PlanSpec {
    fn chapter_ids(&self) -> Result<Vec<u16>, String> {
        if self.version != 1 {
            return Err("Unsupported plan version".into());
        }
        if self.name.trim().is_empty() || self.name.chars().count() > 80 {
            return Err("Give the plan a name of 1–80 characters".into());
        }
        if self.ranges.is_empty() || self.ranges.len() > 66 {
            return Err("Choose 1–66 chapter ranges".into());
        }
        if !(1..=10).contains(&self.chapters_per_day) || !(1..=7).contains(&self.days_per_week) {
            return Err("Choose a valid reading pace".into());
        }
        if let Some(start) = &self.start_date {
            date(start)?;
        }
        let mut chapters = Vec::new();
        let mut seen = HashSet::new();
        for range in &self.ranges {
            if range.start > range.end || range.end >= 1189 {
                return Err("Chapter range is outside the canonical Bible".into());
            }
            for chapter in range.start..=range.end {
                if seen.insert(chapter) {
                    chapters.push(chapter);
                }
            }
        }
        if self
            .target_days
            .is_some_and(|days| days == 0 || usize::from(days) > chapters.len())
        {
            return Err("Use at least one chapter per reading day".into());
        }
        let day_count = self
            .target_days
            .map(usize::from)
            .unwrap_or(chapters.len().div_ceil(usize::from(self.chapters_per_day)));
        if self.attachments.len() > 128 {
            return Err("A portable plan supports up to 128 attachments".into());
        }
        for attachment in &self.attachments {
            if usize::from(attachment.day) >= day_count
                || attachment.id.is_empty()
                || attachment.id.len() > 120
                || !attachment.id.chars().all(|char| {
                    char.is_ascii_alphanumeric() || matches!(char, '-' | '_' | '.' | ':')
                })
            {
                return Err("Invalid plan attachment".into());
            }
        }
        Ok(chapters)
    }

    pub fn days(&self) -> Result<Vec<ReadingDay>, String> {
        let chapters = self.chapter_ids()?;
        let chunks: Vec<&[u16]> = if let Some(count) = self.target_days {
            (0..usize::from(count))
                .map(|index| {
                    &chapters[index * chapters.len() / usize::from(count)
                        ..(index + 1) * chapters.len() / usize::from(count)]
                })
                .collect()
        } else {
            chapters
                .chunks(usize::from(self.chapters_per_day))
                .collect()
        };
        let mut days: Vec<ReadingDay> = chunks
            .into_iter()
            .enumerate()
            .map(|(index, chapters)| ReadingDay {
                index: index as u16,
                chapters: chapters
                    .iter()
                    .map(|index| {
                        let (book, chapter) = canon::chapter_at(usize::from(*index))
                            .expect("validated chapter index");
                        ChapterPosition { book, chapter }
                    })
                    .collect(),
                date: None,
                attachments: self
                    .attachments
                    .iter()
                    .filter(|attachment| usize::from(attachment.day) == index)
                    .cloned()
                    .collect(),
            })
            .collect();
        if let Some(start) = &self.start_date {
            let indices = (0..days.len()).collect::<Vec<_>>();
            assign_dates(&mut days, &indices, date(start)?, self.days_per_week)?;
        }
        Ok(days)
    }

    pub fn encode(&self) -> Result<String, String> {
        self.chapter_ids()?;
        let json = serde_json::to_vec(self).map_err(|error| error.to_string())?;
        Ok(format!("sch1.{}", URL_SAFE_NO_PAD.encode(json)))
    }
}

fn assign_dates(
    days: &mut [ReadingDay],
    indices: &[usize],
    mut cursor: NaiveDate,
    days_per_week: u8,
) -> Result<(), String> {
    let allowed = weekdays(days_per_week);
    for (position, index) in indices.iter().enumerate() {
        while !allowed.contains(&(cursor.weekday().num_days_from_monday() as u8)) {
            cursor = next_date(cursor)?;
        }
        days[*index].date = Some(cursor.format("%Y-%m-%d").to_string());
        if position + 1 < indices.len() {
            cursor = next_date(cursor)?;
        }
    }
    Ok(())
}

pub fn decode(value: &str) -> Result<PlanSpec, String> {
    if value.len() > 16000 {
        return Err("Portable plan link is too large".into());
    }
    let value = value.strip_prefix("sch1.").ok_or("Unsupported plan link")?;
    let json = URL_SAFE_NO_PAD
        .decode(value)
        .map_err(|_| "Invalid portable plan encoding")?;
    let spec: PlanSpec = serde_json::from_slice(&json).map_err(|error| error.to_string())?;
    spec.chapter_ids()?;
    Ok(spec)
}

pub fn catch_up(
    spec: &PlanSpec,
    completed: &[u16],
    today: &str,
) -> Result<Vec<ReadingDay>, String> {
    let mut days = spec.days()?;
    if completed
        .iter()
        .any(|index| usize::from(*index) >= days.len())
    {
        return Err("Progress contains an invalid reading day".into());
    }
    let completed: HashSet<u16> = completed.iter().copied().collect();
    let unread = days
        .iter()
        .enumerate()
        .filter(|(_, day)| !completed.contains(&day.index))
        .map(|(index, _)| index)
        .collect::<Vec<_>>();
    assign_dates(&mut days, &unread, date(today)?, spec.days_per_week)?;
    Ok(days)
}

#[cfg(test)]
mod tests;
