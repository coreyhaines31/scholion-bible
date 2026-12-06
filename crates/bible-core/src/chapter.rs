use crate::{
    canon,
    reference::{self, Reference},
};
use serde::{Deserialize, Serialize};
use std::collections::BTreeSet;

#[derive(Debug, Clone, Deserialize, Serialize, PartialEq, Eq)]
#[serde(rename_all = "camelCase")]
pub struct Verse {
    pub verse: u16,
    pub text: String,
    #[serde(default, skip_serializing_if = "Vec::is_empty")]
    pub footnotes: Vec<String>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub source_reference: Option<String>,
}

#[derive(Debug, Clone, Deserialize, Serialize)]
pub struct Chapter {
    pub translation: String,
    pub book: String,
    pub chapter: u16,
    pub verses: Vec<Verse>,
}

impl Chapter {
    pub fn from_json(value: &str) -> Result<Self, String> {
        let chapter: Self = serde_json::from_str(value).map_err(|e| e.to_string())?;
        chapter.validate()?;
        Ok(chapter)
    }

    pub fn validate(&self) -> Result<(), String> {
        let book = canon::books()
            .iter()
            .find(|book| book.slug == self.book)
            .ok_or("Unknown canonical book slug")?;
        reference::validate(Reference {
            book: book.order,
            chapter: self.chapter,
            verse: None,
            end_chapter: None,
            end_verse: None,
        })?;
        if self
            .verses
            .windows(2)
            .any(|pair| pair[0].verse >= pair[1].verse)
        {
            return Err("Verses must have unique ascending canonical numbers".into());
        }
        for verse in &self.verses {
            reference::validate(Reference {
                book: book.order,
                chapter: self.chapter,
                verse: Some(verse.verse),
                end_chapter: None,
                end_verse: None,
            })?;
        }
        Ok(())
    }

    pub fn verse(&self, number: u16) -> Option<&Verse> {
        self.verses
            .binary_search_by_key(&number, |verse| verse.verse)
            .ok()
            .map(|index| &self.verses[index])
    }
}

#[derive(Debug, Serialize)]
pub struct AlignedVerse<'a> {
    pub verse: u16,
    pub primary: Option<&'a Verse>,
    pub comparison: Option<&'a Verse>,
}

pub fn align<'a>(
    primary: &'a Chapter,
    comparison: &'a Chapter,
) -> Result<Vec<AlignedVerse<'a>>, String> {
    primary.validate()?;
    comparison.validate()?;
    if primary.book != comparison.book || primary.chapter != comparison.chapter {
        return Err("Parallel passages must be the same canonical chapter".into());
    }
    let numbers: BTreeSet<u16> = primary
        .verses
        .iter()
        .chain(&comparison.verses)
        .map(|verse| verse.verse)
        .collect();
    Ok(numbers
        .into_iter()
        .map(|verse| AlignedVerse {
            verse,
            primary: primary.verse(verse),
            comparison: comparison.verse(verse),
        })
        .collect())
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn retrieves_real_source_text_without_reconstructing_it() {
        let chapter = Chapter::from_json(include_str!(
            "../../../data/packs/translations/bsb/john/1.json"
        ))
        .unwrap();
        assert_eq!(
            chapter.verse(1).unwrap().text,
            "In the beginning was the Word, and the Word was with God, and the Word was God."
        );
        assert!(chapter.verse(52).is_none());
    }
    #[test]
    fn aligns_by_verse_number_across_missing_rows() {
        let first = Chapter::from_json(r#"{"translation":"A","book":"john","chapter":1,"verses":[{"verse":1,"text":"first"},{"verse":3,"text":"third"}]}"#).unwrap();
        let second = Chapter::from_json(r#"{"translation":"B","book":"john","chapter":1,"verses":[{"verse":2,"text":"second"},{"verse":3,"text":"comparison"}]}"#).unwrap();
        let rows = align(&first, &second).unwrap();
        assert_eq!(
            rows.iter().map(|row| row.verse).collect::<Vec<_>>(),
            vec![1, 2, 3]
        );
        assert!(rows[0].comparison.is_none());
        assert!(rows[1].primary.is_none());
        assert_eq!(rows[2].comparison.unwrap().text, "comparison");
    }
    #[test]
    fn refuses_duplicate_or_out_of_bounds_source_anchors() {
        assert!(Chapter::from_json(r#"{"translation":"A","book":"john","chapter":1,"verses":[{"verse":1,"text":"one"},{"verse":1,"text":"duplicate"}]}"#).is_err());
        assert!(Chapter::from_json(r#"{"translation":"A","book":"john","chapter":1,"verses":[{"verse":52,"text":"outside"}]}"#).is_err());
    }
}
