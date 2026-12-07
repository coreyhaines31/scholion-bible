use super::{canonical_strong, normalize};
use crate::canon;

#[derive(Debug, Clone, Copy)]
pub enum Field {
    Text,
    Strong,
    Lemma,
}

#[derive(Debug, Clone)]
pub struct Term {
    pub field: Field,
    pub value: String,
    pub excluded: bool,
}

pub struct Query {
    pub terms: Vec<Term>,
    pub book: Option<u8>,
}

pub fn parse(input: &str) -> Result<Query, String> {
    if input.chars().count() > 200 {
        return Err("Keep a search under 200 characters".into());
    }
    let mut parts = Vec::new();
    let mut word = String::new();
    let mut quoted = false;
    for char in input.chars() {
        match char {
            '"' => quoted = !quoted,
            char if char.is_whitespace() && !quoted => {
                if !word.is_empty() {
                    parts.push(std::mem::take(&mut word));
                }
            }
            _ => word.push(char),
        }
    }
    if quoted {
        return Err("Close the quotation mark to search a phrase".into());
    }
    if !word.is_empty() {
        parts.push(word);
    }
    let mut result = Query {
        terms: Vec::new(),
        book: None,
    };
    for word in parts {
        let excluded = word.starts_with('-');
        let word = word.strip_prefix('-').unwrap_or(&word);
        let lower = word.to_ascii_lowercase();
        if lower.starts_with("book:") || lower.starts_with("in:") {
            if excluded {
                return Err("Use the book filter to select a book".into());
            }
            let name = word.split_once(':').map_or("", |(_, name)| name);
            let book = canon::resolve_book(name)?.order;
            if result.book.is_some_and(|previous| previous != book) {
                return Err("Select one book per search".into());
            }
            result.book = Some(book);
            continue;
        }
        let (field, value, prefix) = if lower.starts_with("lemma:") {
            (Field::Lemma, normalize(&word[6..]), false)
        } else if let Some(strong) = canonical_strong(word) {
            (Field::Strong, strong, false)
        } else {
            (Field::Text, normalize(word), word.ends_with('*'))
        };
        if !value.is_empty() {
            let value = if matches!(field, Field::Text) {
                format!(" {value}{}", if prefix { "" } else { " " })
            } else {
                value
            };
            result.terms.push(Term {
                field,
                value,
                excluded,
            });
        }
    }
    Ok(result)
}
