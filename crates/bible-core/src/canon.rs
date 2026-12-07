use serde::{Deserialize, Serialize};
use std::sync::OnceLock;

#[derive(Debug, Clone, Deserialize, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Book {
    pub order: u8,
    pub slug: String,
    pub name: String,
    pub code: String,
    pub chapters: u16,
    pub testament: String,
    pub verse_counts: Vec<u16>,
}

pub fn books() -> &'static [Book] {
    static CANON: OnceLock<Vec<Book>> = OnceLock::new();
    CANON.get_or_init(|| {
        serde_json::from_str(include_str!("../../../data/packs/canon.json"))
            .expect("validated canonical grid")
    })
}

pub fn book(number: u8) -> Option<&'static Book> {
    number
        .checked_sub(1)
        .and_then(|index| books().get(usize::from(index)))
}

fn compact(value: &str) -> String {
    value
        .to_ascii_lowercase()
        .chars()
        .filter(char::is_ascii_alphanumeric)
        .collect()
}

fn aliases(item: &Book) -> Vec<String> {
    let extra = match item.order {
        1 => "gen ge gn",
        2 => "ex exo exod",
        3 => "lev lv le",
        4 => "num nu nm",
        5 => "deut deu dt",
        6 => "josh jos",
        7 => "judg jdg jg",
        8 => "ruth ru rut",
        9 => "1sam 1sa 1sm",
        10 => "2sam 2sa 2sm",
        11 => "1kgs 1ki 1kin",
        12 => "2kgs 2ki 2kin",
        13 => "1chr 1ch 1chron",
        14 => "2chr 2ch 2chron",
        15 => "ezr ez",
        16 => "neh ne",
        17 => "est esth",
        18 => "job jb",
        19 => "ps psa psalm psalms",
        20 => "prov pro pr",
        21 => "eccl ecc ec qoheleth",
        22 => "song sng sos songofsolomon canticles cant",
        23 => "isa is",
        24 => "jer je",
        25 => "lam la",
        26 => "ezek ezk",
        27 => "dan da",
        28 => "hos ho",
        29 => "joel jol",
        30 => "amos am",
        31 => "obad oba ob",
        32 => "jonah jon",
        33 => "mic mi",
        34 => "nah na",
        35 => "hab habakkuk",
        36 => "zeph zep",
        37 => "hag hg",
        38 => "zech zec",
        39 => "mal ml",
        40 => "matt mat mt",
        41 => "mark mrk mk",
        42 => "luke luk lk lu",
        43 => "john jn jhn joh",
        44 => "acts act ac",
        45 => "rom ro rm",
        46 => "1cor 1co",
        47 => "2cor 2co",
        48 => "gal ga",
        49 => "eph ep",
        50 => "phil php pp",
        51 => "col co",
        52 => "1thess 1th 1ths",
        53 => "2thess 2th 2ths",
        54 => "1tim 1ti 1tm",
        55 => "2tim 2ti 2tm",
        56 => "titus tit ti",
        57 => "philemon phm philem",
        58 => "heb he",
        59 => "james jas jam jm",
        60 => "1pet 1pe 1pt",
        61 => "2pet 2pe 2pt",
        62 => "1john 1jn 1jhn",
        63 => "2john 2jn 2jhn",
        64 => "3john 3jn 3jhn",
        65 => "jude jud",
        66 => "rev re revelation revelations apocalypse",
        _ => "",
    };
    let mut values = vec![
        compact(&item.name),
        compact(&item.slug),
        compact(&item.code),
    ];
    values.extend(extra.split_whitespace().map(str::to_owned));
    if let Some((ordinal, name)) = item.name.split_once(' ')
        && let Some(prefix) = match ordinal {
            "1" => Some("i"),
            "2" => Some("ii"),
            "3" => Some("iii"),
            _ => None,
        }
    {
        values.push(format!("{prefix}{}", compact(name)));
    }
    values
}

fn distance(a: &str, b: &str) -> usize {
    let mut previous: Vec<usize> = (0..=b.len()).collect();
    for (i, left) in a.bytes().enumerate() {
        let mut current = vec![i + 1];
        for (j, right) in b.bytes().enumerate() {
            current.push(
                (previous[j] + usize::from(left != right))
                    .min(previous[j + 1] + 1)
                    .min(current[j] + 1),
            );
        }
        previous = current;
    }
    previous[b.len()]
}

pub fn resolve_book(input: &str) -> Result<&'static Book, String> {
    let input = compact(input);
    if input.is_empty() {
        return Err("Enter a Bible book".into());
    }
    if input.as_bytes()[0].is_ascii_digit() && !matches!(input.as_bytes()[0], b'1' | b'2' | b'3') {
        return Err("Invalid book ordinal".into());
    }
    for item in books() {
        if aliases(item).contains(&input) {
            return Ok(item);
        }
    }
    if input.len() < 4 {
        return Err("Unknown or ambiguous book abbreviation".into());
    }
    let mut candidates: Vec<(usize, &Book)> = books()
        .iter()
        .filter(|item| {
            !input.as_bytes()[0].is_ascii_digit() || item.name.as_bytes()[0] == input.as_bytes()[0]
        })
        .map(|item| {
            (
                aliases(item)
                    .iter()
                    .map(|alias| distance(&input, alias))
                    .min()
                    .unwrap_or(usize::MAX),
                item,
            )
        })
        .collect();
    candidates.sort_by_key(|(score, _)| *score);
    match candidates.first() {
        Some((score, item))
            if *score <= 2 && candidates.get(1).is_none_or(|next| next.0 > *score) =>
        {
            Ok(item)
        }
        _ => Err("Unknown or ambiguous Bible book".into()),
    }
}

pub fn chapter_index(number: u8, chapter: u16) -> Option<usize> {
    let item = book(number)?;
    if chapter == 0 || chapter > item.chapters {
        return None;
    }
    Some(
        books()
            .iter()
            .take(usize::from(number - 1))
            .map(|book| usize::from(book.chapters))
            .sum::<usize>()
            + usize::from(chapter - 1),
    )
}

pub fn chapter_at(index: usize) -> Option<(u8, u16)> {
    let mut offset = 0;
    for item in books() {
        if index < offset + usize::from(item.chapters) {
            return Some((item.order, (index - offset + 1) as u16));
        }
        offset += usize::from(item.chapters);
    }
    None
}
