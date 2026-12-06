use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, Deserialize, Serialize, PartialEq, Eq)]
#[serde(deny_unknown_fields)]
pub struct ChapterRange {
    pub start: u16,
    pub end: u16,
}

#[derive(Debug, Clone, Deserialize, Serialize, PartialEq, Eq)]
#[serde(rename_all = "lowercase")]
pub enum AttachmentKind {
    Commentary,
    Map,
    Art,
}

#[derive(Debug, Clone, Deserialize, Serialize, PartialEq, Eq)]
#[serde(deny_unknown_fields)]
pub struct Attachment {
    pub day: u16,
    pub kind: AttachmentKind,
    pub id: String,
}

#[derive(Debug, Clone, Deserialize, Serialize, PartialEq, Eq)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
pub struct PlanSpec {
    pub version: u8,
    pub name: String,
    pub ranges: Vec<ChapterRange>,
    pub chapters_per_day: u16,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub target_days: Option<u16>,
    pub days_per_week: u8,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub start_date: Option<String>,
    #[serde(default, skip_serializing_if = "Vec::is_empty")]
    pub attachments: Vec<Attachment>,
}

#[derive(Debug, Clone, Deserialize, Serialize, PartialEq, Eq)]
pub struct ChapterPosition {
    pub book: u8,
    pub chapter: u16,
}

#[derive(Debug, Clone, Deserialize, Serialize, PartialEq, Eq)]
pub struct ReadingDay {
    pub index: u16,
    pub chapters: Vec<ChapterPosition>,
    pub date: Option<String>,
    pub attachments: Vec<Attachment>,
}

