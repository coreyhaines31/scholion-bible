use crate::canon::{book, resolve_book};
use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, Copy, Deserialize, Serialize, PartialEq, Eq)]
#[serde(rename_all = "camelCase")]
pub struct Reference {
    pub book: u8,
    pub chapter: u16,
    pub verse: Option<u16>,
    pub end_chapter: Option<u16>,
    pub end_verse: Option<u16>,
}

fn number(input: &str, label: &str) -> Result<u16, String> {
    input
        .parse::<u16>()
        .ok()
        .filter(|value| *value > 0)
        .ok_or_else(|| format!("Invalid {label}"))
}

fn location(input: &str) -> Result<(u16, Option<u16>), String> {
    let mut values = input.split(':');
    let chapter = number(values.next().unwrap_or(""), "chapter")?;
    let verse = values
        .next()
        .map(|value| number(value, "verse"))
        .transpose()?;
    if values.next().is_some() {
        return Err("Too many verse separators".into());
    }
    Ok((chapter, verse))
}

pub fn validate(reference: Reference) -> Result<Reference, String> {
    let item = book(reference.book).ok_or("Unknown book number")?;
    let check = |chapter: u16, verse: Option<u16>| -> Result<(), String> {
        let count = chapter
            .checked_sub(1)
            .and_then(|index| item.verse_counts.get(usize::from(index)))
            .ok_or("Chapter is outside this book")?;
        if verse.is_some_and(|verse| verse == 0 || verse > *count) {
            return Err("Verse is outside this chapter".into());
        }
        Ok(())
    };
    check(reference.chapter, reference.verse)?;
    let end_chapter = reference.end_chapter.unwrap_or(reference.chapter);
    check(end_chapter, reference.end_verse)?;
    if (reference.end_chapter.is_some() || reference.end_verse.is_some())
        && (end_chapter, reference.end_verse.unwrap_or(u16::MAX))
            < (reference.chapter, reference.verse.unwrap_or(1))
    {
        return Err("Range ends before it starts".into());
    }
    Ok(reference)
}

pub fn parse(input: &str) -> Result<Reference, String> {
    if input.len() > 160 {
        return Err("Reference is too long".into());
    }
    let input = input.trim();
    let mut letters = false;
    let boundary = input.char_indices().find_map(|(index, char)| {
        if char.is_alphabetic() {
            letters = true;
        }
        (letters && char.is_ascii_digit()).then_some(index)
    });
    let (name, rest) = boundary.map_or((input, ""), |index| input.split_at(index));
    let item = resolve_book(name)?;
    let rest: String = rest
        .chars()
        .filter(|c| !c.is_whitespace())
        .map(|c| if matches!(c, '–' | '—') { '-' } else { c })
        .collect();
    if rest.is_empty() {
        return validate(Reference {
            book: item.order,
            chapter: 1,
            verse: None,
            end_chapter: None,
            end_verse: None,
        });
    }
    let parts: Vec<&str> = rest.split('-').collect();
    if parts.len() > 2 {
        return Err("Use one reference range".into());
    }
    let (chapter, verse) = location(parts[0])?;
    let (end_chapter, end_verse) = if let Some(end) = parts.get(1) {
        if end.contains(':') {
            let (chapter, verse) = location(end)?;
            (Some(chapter), verse)
        } else if verse.is_some() {
            (Some(chapter), Some(number(end, "ending verse")?))
        } else {
            (Some(number(end, "ending chapter")?), None)
        }
    } else {
        (None, None)
    };
    validate(Reference {
        book: item.order,
        chapter,
        verse,
        end_chapter,
        end_verse,
    })
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::canon::{chapter_at, chapter_index};
    #[test]
    fn resolves_common_abbreviations_and_typos() {
        assert_eq!(
            (
                parse("jn 3:16").unwrap().book,
                parse("jn 3:16").unwrap().verse
            ),
            (43, Some(16))
        );
        assert_eq!(
            (
                parse("1co13").unwrap().book,
                parse("1co13").unwrap().chapter
            ),
            (46, 13)
        );
        assert_eq!(parse("revalation 21").unwrap().book, 66);
        assert_eq!(parse("II Corinthians 4:6").unwrap().book, 47);
    }
    #[test]
    fn validates_actual_chapter_and_verse_bounds() {
        for value in [
            "John 22",
            "John 1:52",
            "Psalm 119:177",
            "Genesis 0",
            "0John 1",
            "4John 1",
            "John 3:18-16",
            "Revelation 22-23",
            "John 3:0",
            "John 3:16-4:999",
        ] {
            assert!(parse(value).is_err(), "{value}");
        }
        assert!(parse("Psalm 119:176").is_ok());
        assert!(parse("John 3:16–18").is_ok());
    }
    #[test]
    fn maps_all_chapters_without_off_by_one_errors() {
        assert_eq!(chapter_at(0), Some((1, 1)));
        assert_eq!(chapter_at(1188), Some((66, 22)));
        assert_eq!(chapter_at(1189), None);
        for index in 0..1189 {
            let (book, chapter) = chapter_at(index).unwrap();
            assert_eq!(chapter_index(book, chapter), Some(index));
        }
    }
}
