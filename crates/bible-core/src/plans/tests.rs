use super::*;
fn plan() -> PlanSpec {
    PlanSpec {
        version: 1,
        name: "A week in John".into(),
        ranges: vec![ChapterRange {
            start: canon::chapter_index(43, 1).unwrap() as u16,
            end: canon::chapter_index(43, 7).unwrap() as u16,
        }],
        chapters_per_day: 1,
        target_days: None,
        days_per_week: 7,
        start_date: None,
        attachments: vec![],
    }
}
#[test]
fn expands_real_chapters_and_balances_a_complete_bible_plan() {
    let days = plan().days().unwrap();
    assert_eq!(days.len(), 7);
    assert_eq!(
        days[6].chapters[0],
        ChapterPosition {
            book: 43,
            chapter: 7
        }
    );
    let mut whole = plan();
    whole.ranges = vec![ChapterRange {
        start: 0,
        end: 1188,
    }];
    whole.target_days = Some(365);
    let days = whole.days().unwrap();
    assert_eq!(days.len(), 365);
    assert_eq!(
        days.iter().map(|day| day.chapters.len()).sum::<usize>(),
        1189
    );
    assert_eq!(
        days.last().unwrap().chapters.last().unwrap(),
        &ChapterPosition {
            book: 66,
            chapter: 22
        }
    );
    assert!(days.iter().all(|day| [3, 4].contains(&day.chapters.len())));
}
#[test]
fn schedules_weekdays_as_calendar_dates_across_dst() {
    let mut spec = plan();
    spec.days_per_week = 5;
    spec.start_date = Some("2026-03-06".into());
    let days = spec.days().unwrap();
    assert_eq!(days[0].date.as_deref(), Some("2026-03-06"));
    assert_eq!(days[1].date.as_deref(), Some("2026-03-09"));
    assert_eq!(days[2].date.as_deref(), Some("2026-03-10"));
    spec.start_date = Some("2026-12-05".into());
    assert_eq!(spec.days().unwrap()[0].date.as_deref(), Some("2026-12-07"));
}
#[test]
fn keeps_completed_days_when_catching_up() {
    let mut spec = plan();
    spec.start_date = Some("2026-12-06".into());
    let days = catch_up(&spec, &[0, 1], "2026-12-20").unwrap();
    assert_eq!(days[0].date.as_deref(), Some("2026-12-06"));
    assert_eq!(days[1].date.as_deref(), Some("2026-12-07"));
    assert_eq!(days[2].date.as_deref(), Some("2026-12-20"));
    assert!(catch_up(&spec, &[999], "2026-12-20").is_err());
}
#[test]
fn round_trips_unicode_and_attachments_without_accounts() {
    let mut spec = plan();
    spec.name = "John · λόγος".into();
    spec.attachments.push(Attachment {
        day: 0,
        kind: AttachmentKind::Commentary,
        id: "mhc-john-1-1".into(),
    });
    assert_eq!(decode(&spec.encode().unwrap()).unwrap(), spec);
    assert_eq!(spec.days().unwrap()[0].attachments.len(), 1);
    assert!(decode("sch2.invalid").is_err());
    spec.ranges[0].end = 1189;
    assert!(spec.encode().is_err());
    spec = plan();
    spec.start_date = Some("2026-02-30".into());
    assert!(spec.days().is_err());
}
