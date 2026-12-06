# Portable reading plans v1

A plan contains chapter ranges, a reading pace, optional calendar start, and optional commentary/map/art attachments. Progress and notes are separate browser-local data and never included in a shared plan link.

```json
{
  "version": 1,
  "name": "Begin in Genesis",
  "ranges": [{ "start": 0, "end": 6 }],
  "chaptersPerDay": 1,
  "daysPerWeek": 7
}
```

Chapter indices are zero-based in canonical order, from Genesis 1 (0) through Revelation 22 (1188). Ranges preserve their supplied order and remove overlaps. This v1 builder uses whole chapters; chronology is deferred until its editorial decisions are settled.

`targetDays` optionally balances the selected chapters into an exact number of nonempty readings, such as all 1,189 chapters across 365 readings. Otherwise `chaptersPerDay` determines the groups. Reading days retain stable zero-based indices for progress and attachments.

No `startDate` means a rolling plan with no assigned calendar dates. Calendar dates use exact `YYYY-MM-DD` values, never elapsed 24-hour timestamps, so daylight-saving changes do not shift readings. Seven days per week includes every day; five means Monday–Friday; three means Monday, Wednesday, Friday. The first reading uses the first permitted day on or after the chosen start. Catch-up keeps completed days intact and schedules only unread days from the selected resume date.

An attachment is `{ "day": 0, "kind": "commentary", "id": "mhc-john-1-1" }`, with kinds `commentary`, `map`, or `art`. IDs refer to the local source catalog; external executable links are not part of the format.

Shared documents use `sch1.` followed by URL-safe base64 JSON. Decoding validates version, lengths, ranges, pace, dates, attachments and unknown fields. Import never silently discards unsupported fields. Links preview the plan before adding it to the user's local library; copying a link does not publish progress or personal notes.
