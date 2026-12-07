mod query;
use crate::reference::{self, Reference};
use query::{Field, Term};
use serde::{Deserialize, Serialize};
use std::collections::{BTreeSet, HashMap, HashSet};
use unicode_normalization::{UnicodeNormalization, char::is_combining_mark};

#[derive(Debug, Clone, Deserialize, Serialize)]
pub struct CorpusVerse {
    pub book: u8,
    pub chapter: u16,
    pub verse: u16,
    pub text: String,
    #[serde(default)]
    pub strongs: Vec<String>,
    #[serde(default)]
    pub lemmas: Vec<String>,
    #[serde(
        default,
        rename = "sourceReference",
        skip_serializing_if = "Option::is_none"
    )]
    pub source_reference: Option<String>,
}

#[derive(Debug, Default, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct SearchOptions {
    pub book: Option<u8>,
    pub testament: Option<String>,
    pub offset: Option<usize>,
    pub limit: Option<usize>,
}

#[derive(Debug, Serialize)]
pub struct SearchHit {
    pub book: u8,
    pub chapter: u16,
    pub verse: u16,
    pub text: String,
    #[serde(rename = "sourceReference", skip_serializing_if = "Option::is_none")]
    pub source_reference: Option<String>,
}

#[derive(Debug, Serialize)]
pub struct SearchPage {
    pub total: usize,
    pub offset: usize,
    pub hits: Vec<SearchHit>,
}

struct Row {
    verse: CorpusVerse,
    normalized: String,
}

pub struct SearchEngine {
    rows: Vec<Row>,
    strongs: HashMap<String, Vec<usize>>,
    lemmas: HashMap<String, Vec<usize>>,
}

pub fn normalize(value: &str) -> String {
    let mut result = String::new();
    for char in value
        .nfkd()
        .filter(|char| !is_combining_mark(*char))
        .flat_map(char::to_lowercase)
    {
        let char = if char == 'ς' { 'σ' } else { char };
        if char.is_alphanumeric() {
            result.push(char);
        } else if !matches!(char, '\'' | '’' | 'ʼ') && !result.ends_with(' ') {
            result.push(' ');
        }
    }
    result.trim().to_owned()
}

pub fn canonical_strong(value: &str) -> Option<String> {
    let value = value.to_ascii_uppercase();
    if !matches!(value.as_bytes().first(), Some(b'G' | b'H')) {
        return None;
    }
    let rest = &value[1..];
    let digits: String = rest.chars().take_while(char::is_ascii_digit).collect();
    let suffix = &rest[digits.len()..];
    if digits.is_empty() || !suffix.bytes().all(|char| char.is_ascii_alphabetic()) {
        return None;
    }
    let number = digits.parse::<u32>().ok()?;
    Some(format!("{}{number}{suffix}", &value[..1]))
}

impl SearchEngine {
    pub fn from_json(input: &str) -> Result<Self, String> {
        Self::new(serde_json::from_str(input).map_err(|e| e.to_string())?)
    }

    pub fn new(mut verses: Vec<CorpusVerse>) -> Result<Self, String> {
        verses.sort_by_key(|verse| (verse.book, verse.chapter, verse.verse));
        let mut seen = HashSet::new();
        let mut engine = Self {
            rows: Vec::with_capacity(verses.len()),
            strongs: HashMap::new(),
            lemmas: HashMap::new(),
        };
        for mut verse in verses {
            reference::validate(Reference {
                book: verse.book,
                chapter: verse.chapter,
                verse: Some(verse.verse),
                end_chapter: None,
                end_verse: None,
            })?;
            if !seen.insert((verse.book, verse.chapter, verse.verse)) {
                return Err("Duplicate canonical search row".into());
            }
            verse.strongs = verse
                .strongs
                .iter()
                .filter_map(|strong| canonical_strong(strong))
                .collect::<BTreeSet<_>>()
                .into_iter()
                .collect();
            verse.lemmas = verse
                .lemmas
                .iter()
                .map(|lemma| normalize(lemma))
                .filter(|lemma| !lemma.is_empty())
                .collect::<BTreeSet<_>>()
                .into_iter()
                .collect();
            let index = engine.rows.len();
            for strong in &verse.strongs {
                engine
                    .strongs
                    .entry(strong.clone())
                    .or_default()
                    .push(index);
            }
            for lemma in &verse.lemmas {
                engine.lemmas.entry(lemma.clone()).or_default().push(index);
            }
            engine.rows.push(Row {
                normalized: format!(" {} ", normalize(&verse.text)),
                verse,
            });
        }
        Ok(engine)
    }

    pub fn search(&self, input: &str, options: SearchOptions) -> Result<SearchPage, String> {
        if options
            .book
            .is_some_and(|number| crate::canon::book(number).is_none())
        {
            return Err("Unknown search book".into());
        }
        if options
            .testament
            .as_deref()
            .is_some_and(|value| !["OT", "NT"].contains(&value))
        {
            return Err("Unknown testament scope".into());
        }
        let query = query::parse(input)?;
        let offset = options.offset.unwrap_or(0);
        let limit = options.limit.unwrap_or(50).clamp(1, 200);
        let mut page = SearchPage {
            total: 0,
            offset,
            hits: Vec::new(),
        };
        if query.terms.is_empty()
            && query.book.is_none()
            && options.book.is_none()
            && options.testament.is_none()
        {
            return Ok(page);
        }
        let mut smallest: Option<&Vec<usize>> = None;
        for term in query.terms.iter().filter(|term| !term.excluded) {
            let postings = match term.field {
                Field::Strong => Some(self.strongs.get(&term.value)),
                Field::Lemma => Some(self.lemmas.get(&term.value)),
                Field::Text => None,
            };
            if let Some(postings) = postings {
                let Some(postings) = postings else {
                    return Ok(page);
                };
                if smallest.is_none_or(|previous| previous.len() > postings.len()) {
                    smallest = Some(postings);
                }
            }
        }
        let candidates: Box<dyn Iterator<Item = usize> + '_> = match smallest {
            Some(values) => Box::new(values.iter().copied()),
            None => Box::new(0..self.rows.len()),
        };
        for index in candidates {
            let row = &self.rows[index];
            if options.book.is_some_and(|book| row.verse.book != book)
                || query.book.is_some_and(|book| row.verse.book != book)
            {
                continue;
            }
            if options.testament.as_deref() == Some("OT") && row.verse.book >= 40
                || options.testament.as_deref() == Some("NT") && row.verse.book < 40
            {
                continue;
            }
            if row.verse.text.is_empty() && smallest.is_none() {
                continue;
            }
            if !query
                .terms
                .iter()
                .all(|term| Self::matches(row, term) != term.excluded)
            {
                continue;
            }
            if page.total >= offset && page.hits.len() < limit {
                page.hits.push(SearchHit {
                    book: row.verse.book,
                    chapter: row.verse.chapter,
                    verse: row.verse.verse,
                    text: row.verse.text.clone(),
                    source_reference: row.verse.source_reference.clone(),
                });
            }
            page.total += 1;
        }
        Ok(page)
    }

    fn matches(row: &Row, term: &Term) -> bool {
        match term.field {
            Field::Strong => row.verse.strongs.contains(&term.value),
            Field::Lemma => row.verse.lemmas.contains(&term.value),
            Field::Text => row.normalized.contains(&term.value),
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    fn engine() -> SearchEngine {
        let rows = vec![
            CorpusVerse { book: 1, chapter: 1, verse: 1, text: "In the beginning God created the heavens and the earth.".into(), strongs: vec!["H7225".into()], lemmas: vec!["רֵאשִׁית".into()], source_reference: None },
            CorpusVerse { book: 40, chapter: 24, verse: 27, text: "For just as the lightning comes from the east and flashes as far as the west, so also will be the coming of the Son of Man.".into(), strongs: vec![], lemmas: vec![], source_reference: None },
            CorpusVerse { book: 43, chapter: 1, verse: 1, text: "In the beginning was the Word, and the Word was with God, and the Word was God.".into(), strongs: vec!["G3056".into()], lemmas: vec!["λόγος".into()], source_reference: None },
            CorpusVerse { book: 43, chapter: 1, verse: 5, text: "The Light shines in the darkness, and the darkness has not overcome it.".into(), strongs: vec!["G5457".into()], lemmas: vec!["φῶς".into()], source_reference: None },
        ];
        SearchEngine::new(rows).unwrap()
    }
    #[test]
    fn matches_phrases_exclusions_and_book_scopes() {
        let engine = engine();
        assert_eq!(
            engine
                .search("\"in the beginning\"", SearchOptions::default())
                .unwrap()
                .total,
            2
        );
        assert_eq!(
            engine
                .search("\"in the beginning\" -created", SearchOptions::default())
                .unwrap()
                .total,
            1
        );
        assert_eq!(
            engine
                .search("God book:john", SearchOptions::default())
                .unwrap()
                .total,
            1
        );
        assert_eq!(
            engine
                .search(
                    "God",
                    SearchOptions {
                        book: Some(1),
                        ..Default::default()
                    }
                )
                .unwrap()
                .total,
            1
        );
        assert!(
            engine
                .search("God book:nonsense", SearchOptions::default())
                .is_err()
        );
    }
    #[test]
    fn distinguishes_whole_words_from_explicit_prefixes() {
        let engine = engine();
        assert_eq!(
            engine
                .search("light", SearchOptions::default())
                .unwrap()
                .total,
            1
        );
        assert_eq!(
            engine
                .search("light*", SearchOptions::default())
                .unwrap()
                .total,
            2
        );
        assert!(
            engine
                .search("\"unclosed", SearchOptions::default())
                .is_err()
        );
    }
    #[test]
    fn normalizes_lexical_ids_and_pointed_original_languages() {
        let engine = engine();
        assert_eq!(
            engine
                .search("g03056", SearchOptions::default())
                .unwrap()
                .total,
            1
        );
        assert_eq!(
            engine
                .search("lemma:λογος", SearchOptions::default())
                .unwrap()
                .total,
            1
        );
        assert_eq!(
            engine
                .search("lemma:ראשית", SearchOptions::default())
                .unwrap()
                .total,
            1
        );
        assert_eq!(normalize("λόγος"), normalize("ΛΟΓΟΣ"));
    }
    #[test]
    fn paginates_without_losing_the_total_or_canonical_order() {
        let page = engine()
            .search(
                "\"in the beginning\"",
                SearchOptions {
                    offset: Some(1),
                    limit: Some(1),
                    ..Default::default()
                },
            )
            .unwrap();
        assert_eq!(page.total, 2);
        assert_eq!(page.hits[0].book, 43);
        assert_eq!(
            engine()
                .search("G999999", SearchOptions::default())
                .unwrap()
                .total,
            0
        );
    }
}
