#!/usr/bin/env python3
"""Normalize pinned OpenBible crossrefs and the CrossWire MHC zCom4 edition.

Original importer code: MIT. Source texts/data retain their own licenses.
Uses only the Python standard library; no SWORD library code is bundled.
"""
from __future__ import annotations
import argparse
import collections
import hashlib
import html
from html.parser import HTMLParser
import json
from pathlib import Path
import re
import struct
import subprocess
import zipfile
import zlib

ROOT = Path(__file__).resolve().parent
BOOKS = [
    ('Gen', 'Genesis'), ('Exod', 'Exodus'), ('Lev', 'Leviticus'), ('Num', 'Numbers'), ('Deut', 'Deuteronomy'),
    ('Josh', 'Joshua'), ('Judg', 'Judges'), ('Ruth', 'Ruth'), ('1Sam', '1 Samuel'), ('2Sam', '2 Samuel'),
    ('1Kgs', '1 Kings'), ('2Kgs', '2 Kings'), ('1Chr', '1 Chronicles'), ('2Chr', '2 Chronicles'),
    ('Ezra', 'Ezra'), ('Neh', 'Nehemiah'), ('Esth', 'Esther'), ('Job', 'Job'), ('Ps', 'Psalms'),
    ('Prov', 'Proverbs'), ('Eccl', 'Ecclesiastes'), ('Song', 'Song of Solomon'), ('Isa', 'Isaiah'),
    ('Jer', 'Jeremiah'), ('Lam', 'Lamentations'), ('Ezek', 'Ezekiel'), ('Dan', 'Daniel'), ('Hos', 'Hosea'),
    ('Joel', 'Joel'), ('Amos', 'Amos'), ('Obad', 'Obadiah'), ('Jonah', 'Jonah'), ('Mic', 'Micah'), ('Nah', 'Nahum'),
    ('Hab', 'Habakkuk'), ('Zeph', 'Zephaniah'), ('Hag', 'Haggai'), ('Zech', 'Zechariah'), ('Mal', 'Malachi'),
    ('Matt', 'Matthew'), ('Mark', 'Mark'), ('Luke', 'Luke'), ('John', 'John'), ('Acts', 'Acts'),
    ('Rom', 'Romans'), ('1Cor', '1 Corinthians'), ('2Cor', '2 Corinthians'), ('Gal', 'Galatians'),
    ('Eph', 'Ephesians'), ('Phil', 'Philippians'), ('Col', 'Colossians'), ('1Thess', '1 Thessalonians'),
    ('2Thess', '2 Thessalonians'), ('1Tim', '1 Timothy'), ('2Tim', '2 Timothy'), ('Titus', 'Titus'),
    ('Phlm', 'Philemon'), ('Heb', 'Hebrews'), ('Jas', 'James'), ('1Pet', '1 Peter'), ('2Pet', '2 Peter'),
    ('1John', '1 John'), ('2John', '2 John'), ('3John', '3 John'), ('Jude', 'Jude'), ('Rev', 'Revelation'),
]
BOOK_NUM = {osis: i + 1 for i, (osis, _) in enumerate(BOOKS)}
SOURCE_FILES = {
    'openbible-crossrefs': {
        'filename': 'cross-references.zip',
        'url': 'https://a.openbible.info/data/cross-references.zip',
        'sha256': 'bae14b4b409c00551173115e44c0376611739849a74f3837517a7792ec7141d9',
    },
    'mhc': {
        'filename': 'MHC.zip',
        'url': 'https://www.crosswire.org/ftpmirror/pub/sword/packages/rawzip/MHC.zip',
        'sha256': '6bcb936873ca144e317805e5c1677940fd86e2403f7c14517752e44f25c8882b',
    },
}


def sha256(path: Path) -> str:
    return hashlib.sha256(path.read_bytes()).hexdigest()


def read_archive(source_id: str) -> zipfile.ZipFile:
    spec = SOURCE_FILES[source_id]
    path = ROOT / 'raw' / spec['filename']
    if sha256(path) != spec['sha256']:
        raise ValueError(f"Pinned hash mismatch for {path.name}; review the source before updating its hash")
    return zipfile.ZipFile(path)


def write_json(path: Path, value) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(value, ensure_ascii=False, separators=(',', ':')) + '\n', encoding='utf-8')


def ref(value: str) -> dict[str, int]:
    match = re.fullmatch(r'([1-3]?[A-Za-z]+)\.(\d+)\.(\d+)', value)
    if not match or match[1] not in BOOK_NUM:
        raise ValueError(f'Invalid OSIS reference: {value!r}')
    return {'book': BOOK_NUM[match[1]], 'chapter': int(match[2]), 'verse': int(match[3])}


class PlainOSIS(HTMLParser):
    """Preserve paragraph/title boundaries and discard all input markup."""
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.parts: list[str] = []
        self.titles: list[str] = []
        self.title_parts: list[str] | None = None
        self.hidden = 0

    def boundary(self):
        self.parts.append('\n\n')

    def handle_startendtag(self, tag, attrs):
        attrs = dict(attrs)
        if tag == 'div' and attrs.get('type') in {'x-p', 'paragraph', 'introduction'}:
            self.boundary()
        elif tag in {'br', 'lb', 'p'}:
            self.boundary()

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        if tag in {'script', 'style'}:
            self.hidden += 1
        if tag in {'p', 'title', 'br', 'lb', 'list', 'item', 'div'}:
            self.boundary()
        if tag == 'title':
            self.title_parts = []
        if tag == 'hi' and attrs.get('type') == 'super':
            self.parts.append(' ')

    def handle_endtag(self, tag):
        if tag in {'script', 'style'}:
            self.hidden = max(0, self.hidden - 1)
        if tag == 'title' and self.title_parts is not None:
            title = re.sub(r'</?[A-Za-z][^>]*>', '', html.unescape(''.join(self.title_parts)))
            title = ' '.join(title.split())
            if title:
                self.titles.append(title)
            self.title_parts = None
        if tag in {'p', 'title', 'br', 'lb', 'list', 'item', 'div'}:
            self.boundary()

    def handle_data(self, value):
        if not self.hidden:
            self.parts.append(value)
            if self.title_parts is not None:
                self.title_parts.append(value)

    def result(self) -> tuple[list[str], list[str]]:
        raw = ''.join(self.parts).replace('\r\n', '\n').replace('\r', '\n')
        paragraphs = []
        for value in re.split(r'\n\s*\n', raw):
            cleaned = re.sub(r'</?[A-Za-z][^>]*>', '', html.unescape(value))
            cleaned = ' '.join(cleaned.split())
            cleaned = re.sub(r'\s+([,.;:!?])', r'\1', cleaned)
            if cleaned:
                paragraphs.append(cleaned)
        return paragraphs, self.titles


def plain_osis(value: str) -> tuple[list[str], list[str]]:
    parser = PlainOSIS()
    parser.feed(value)
    parser.close()
    return parser.result()


def normalize_mhc() -> tuple[dict, dict[tuple[int, int], int]]:
    archive = read_archive('mhc')
    base = 'modules/comments/zcom4/mhc/'
    chapters: dict[tuple[int, int], dict] = {}
    lengths: dict[tuple[int, int], int] = {}
    gaps: list[dict] = []
    totals = collections.Counter()
    for testament in ('ot', 'nt'):
        compressed = archive.read(base + testament + '.bzz')
        blocks = []
        for position, size, expected_size in struct.iter_unpack('<III', archive.read(base + testament + '.bzs')):
            value = zlib.decompress(compressed[position:position + size])
            if len(value) != expected_size:
                raise ValueError(f'{testament} decompressed block length mismatch')
            blocks.append(value)
        current = None
        verse = 0
        previous_pointer = None
        previous_section = None
        for index, pointer in enumerate(struct.iter_unpack('<III', archive.read(base + testament + '.bzv'))):
            block, position, size = pointer
            if size and (block >= len(blocks) or position + size > len(blocks[block])):
                raise ValueError(f'{testament} index {index} exceeds decompressed block')
            raw = blocks[block][position:position + size].decode('utf-8') if size else ''
            chapter_match = re.search(r'<chapter\b[^>]*\bsID="([^".]+)\.(\d+)"', raw)
            book_match = re.search(r'<div\b(?=[^>]*\bosisID="([^"]+)")(?=[^>]*\bsID=)(?=[^>]*\btype="book")[^>]*>', raw)
            if chapter_match:
                if current:
                    lengths[current] = verse
                osis = chapter_match[1]
                current = (BOOK_NUM[osis], int(chapter_match[2]))
                verse = 0
                paragraphs, headings = plain_osis(raw)
                chapters[current] = {'book': current[0], 'osis': osis, 'chapter': current[1], 'sourceId': 'mhc', 'introduction': paragraphs, 'sections': []}
                previous_pointer = previous_section = None
                totals['chapters'] += 1
            elif book_match:
                if current:
                    lengths[current] = verse
                current = None
                verse = 0
                previous_pointer = previous_section = None
                totals['books'] += 1
            elif current:
                verse += 1
                totals['verseSlots'] += 1
                if not size:
                    gaps.append({'book': current[0], 'chapter': current[1], 'verse': verse, 'reason': 'Empty SWORD verse index entry'})
                    previous_pointer = previous_section = None
                    continue
                if previous_pointer == pointer and previous_section is not None:
                    previous_section['endVerse'] = verse
                    continue
                paragraphs, headings = plain_osis(raw)
                if not paragraphs:
                    gaps.append({'book': current[0], 'chapter': current[1], 'verse': verse, 'reason': 'Source entry has no visible text'})
                    previous_pointer = previous_section = None
                    continue
                osis = chapters[current]['osis']
                section = {
                    'id': f'mhc-{osis.lower()}-{current[1]}-{verse}',
                    'startVerse': verse,
                    'endVerse': verse,
                    'title': headings[0] if headings else f'Verse {verse}',
                    'headings': headings,
                    'paragraphs': paragraphs,
                }
                chapters[current]['sections'].append(section)
                previous_section = section
                previous_pointer = pointer
                totals['sections'] += 1
            else:
                totals['metadataEntries'] += 1
        if current:
            lengths[current] = verse
    assert totals['books'] == 66 and totals['chapters'] == 1189
    assert totals['verseSlots'] == 31102
    assert lengths[(1, 1)] == 31 and lengths[(19, 23)] == 6 and lengths[(43, 3)] == 36
    all_sections = []
    for (book, chapter), data in sorted(chapters.items()):
        data['verseCount'] = lengths[(book, chapter)]
        write_json(ROOT / 'normalized' / 'commentary' / str(book) / f'{chapter}.json', data)
        for section in data['sections']:
            all_sections.append({'book': book, 'chapter': chapter, 'sourceId': 'mhc', **section})
    with (ROOT / 'normalized' / 'commentary.jsonl').open('w', encoding='utf-8') as stream:
        for section in all_sections:
            stream.write(json.dumps(section, ensure_ascii=False, separators=(',', ':')) + '\n')
    write_json(ROOT / 'normalized' / 'commentary-gaps.json', gaps)
    write_json(ROOT / 'normalized' / 'canonical-verse-counts.json', {f'{book}.{chapter}': count for (book, chapter), count in sorted(lengths.items())})
    result = dict(totals)
    result['gapCount'] = len(gaps)
    result['gaps'] = gaps
    result['normalizedTextCharacters'] = sum(len(p) for v in all_sections for p in v['paragraphs'])
    return result, lengths


def normalize_crossrefs(lengths) -> dict:
    archive = read_archive('openbible-crossrefs')
    source = archive.read('cross_references.txt').decode('utf-8-sig')
    chapters = collections.defaultdict(lambda: collections.defaultdict(list))
    errors = []
    mappings = []
    totals = collections.Counter()
    with (ROOT / 'normalized' / 'cross-references.jsonl').open('w', encoding='utf-8') as verbose, (ROOT / 'normalized' / 'cross-references.compact.jsonl').open('w', encoding='utf-8') as compact:
        for row_number, row in enumerate(source.splitlines()[1:], start=2):
            try:
                raw_from, raw_to, raw_votes = row.split('\t')
                targets = raw_to.split('-')
                source_points = [raw_from, targets[0], targets[1] if len(targets) == 2 else targets[0]]
                normalized_points = []
                row_mappings = []
                for source_point in source_points:
                    canonical_point = '3John.1.14' if source_point == '3John.1.15' else source_point
                    normalized_points.append(ref(canonical_point))
                    if canonical_point != source_point:
                        row_mappings.append({'source': source_point, 'canonical': canonical_point, 'reason': 'The closing greeting is included in verse 14 on the KJV grid.'})
                from_verse, start, end = normalized_points
                if len(targets) > 2 or (start['book'], start['chapter'], start['verse']) > (end['book'], end['chapter'], end['verse']):
                    raise ValueError('Target range is reversed or invalid')
                for point in (from_verse, start, end):
                    if point['verse'] < 1 or point['verse'] > lengths.get((point['book'], point['chapter']), 0):
                        raise ValueError(f'Out-of-grid reference: {point}')
                votes = int(raw_votes)
                entry = {'from': from_verse, 'to': {'start': start, 'end': end}, 'votes': votes, 'sourceId': 'openbible-crossrefs'}
                if row_mappings:
                    entry['sourceReferences'] = {'from': raw_from, 'to': raw_to}
                    entry['versificationMappings'] = row_mappings
                    mappings.append({'row': row_number, 'from': raw_from, 'to': raw_to, 'mappings': row_mappings})
                verbose.write(json.dumps(entry, separators=(',', ':')) + '\n')
                # Compact rows contain from B/C/V, target-start B/C/V, target-end B/C/V, votes.
                compact.write(json.dumps([*from_verse.values(), *start.values(), *end.values(), votes], separators=(',', ':')) + '\n')
                chapter_entry = {'start': start, 'end': end, 'votes': votes}
                if row_mappings:
                    chapter_entry['sourceReferences'] = entry['sourceReferences']
                    chapter_entry['versificationMappings'] = row_mappings
                chapters[(from_verse['book'], from_verse['chapter'])][str(from_verse['verse'])].append(chapter_entry)
                totals['references'] += 1
                if votes < 0:
                    totals['negativeVoteReferences'] += 1
                if start != end:
                    totals['rangeTargets'] += 1
            except (ValueError, KeyError) as error:
                errors.append({'row': row_number, 'source': row, 'error': str(error)})
    for (book, chapter), verses in sorted(chapters.items()):
        for records in verses.values():
            records.sort(key=lambda v: (-v['votes'], v['start']['book'], v['start']['chapter'], v['start']['verse']))
        write_json(ROOT / 'normalized' / 'crossrefs' / str(book) / f'{chapter}.json', {'book': book, 'chapter': chapter, 'sourceId': 'openbible-crossrefs', 'verses': dict(verses)})
    write_json(ROOT / 'normalized' / 'cross-reference-errors.json', errors)
    write_json(ROOT / 'normalized' / 'versification-mappings.json', mappings)
    totals['mappedRows'] = len(mappings)
    totals['chaptersWithReferences'] = len(chapters)
    totals['versesWithReferences'] = sum(len(v) for v in chapters.values())
    result = dict(totals)
    result['rejectedRows'] = len(errors)
    result['sourceHeader'] = source.splitlines()[0]
    return result


def manifest() -> list[dict]:
    return [
        {
            'id': 'openbible-crossrefs', 'name': 'OpenBible.info Bible Cross References',
            'license': 'CC-BY-4.0', 'licenseUrl': 'https://creativecommons.org/licenses/by/4.0/',
            'url': SOURCE_FILES['openbible-crossrefs']['url'],
            'sourceUrl': 'https://www.openbible.info/labs/cross-references/',
            'attribution': 'Bible cross-reference data by OpenBible.info, licensed under CC BY 4.0. Normalized to structured references, mapped to the KJV verse grid where logged, and sorted by votes.',
            'fetchedAt': '2026-12-06', 'edition': '2026-11-30 snapshot (archive header)',
            'sha256': SOURCE_FILES['openbible-crossrefs']['sha256'],
            'rawFile': 'raw/cross-references.zip',
            'notes': 'Only references and votes are imported. ESV quotations on the website are not downloaded or imported as Bible text. The source page links its attribution license to CC BY 4.0.',
        },
        {
            'id': 'mhc', 'name': "Matthew Henry’s Complete Commentary on the Whole Bible (SWORD MHC 2.2)",
            'license': 'Public-Domain', 'licenseUrl': 'https://www.crosswire.org/sword/modules/ModInfo.jsp?modName=MHC',
            'url': SOURCE_FILES['mhc']['url'],
            'sourceUrl': 'https://www.crosswire.org/sword/modules/ModInfo.jsp?modName=MHC',
            'attribution': "Matthew Henry’s Complete Commentary on the Whole Bible. CrossWire SWORD MHC 2.2 (2022-08-29), Public Domain—Copy Freely. Prepared from CCEL; source edition acknowledges Logos Research, Inc.",
            'fetchedAt': '2026-12-06', 'edition': '2.2; SwordVersionDate 2022-08-29',
            'sha256': SOURCE_FILES['mhc']['sha256'], 'rawFile': 'raw/MHC.zip',
            'notes': 'This is the SWORD edition explicitly marked Public Domain, not a direct CCEL web edition. OSIS markup has been converted to plain-text paragraphs. Original titles and historical dates are retained as source text; they are not editorial endorsements.',
        },
    ]


def main():
    global ROOT
    parser = argparse.ArgumentParser()
    parser.add_argument('--root', type=Path, default=ROOT)
    parser.add_argument('--fetch', action='store_true', help='Fetch pinned archives before normalization')
    options = parser.parse_args()
    ROOT = options.root.resolve()
    (ROOT / 'raw').mkdir(exist_ok=True)
    (ROOT / 'normalized').mkdir(exist_ok=True)
    if options.fetch:
        for spec in SOURCE_FILES.values():
            subprocess.run(['curl', '--fail', '--location', '--silent', '--show-error', spec['url'], '-o', str(ROOT / 'raw' / spec['filename'])], check=True)
    commentary, verse_counts = normalize_mhc()
    crossrefs = normalize_crossrefs(verse_counts)
    write_json(ROOT / 'normalized' / 'books.json', [{'id': i + 1, 'osis': osis, 'name': name} for i, (osis, name) in enumerate(BOOKS)])
    write_json(ROOT / 'manifest.json', manifest())
    report = {'generatedAt': '2026-12-06', 'commentary': commentary, 'crossReferences': crossrefs}
    write_json(ROOT / 'report.json', report)
    print(json.dumps(report, indent=2))


if __name__ == '__main__':
    main()
