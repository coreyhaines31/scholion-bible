from pathlib import Path
import argparse
import collections
import hashlib
import json
import os
import re
import sqlite3
import tempfile
import unicodedata

SCHEMA_VERSION = 1
APPLICATION_ID = 0x5343484C
ALLOWED_LICENSES = {'Public Domain', 'Public-Domain', 'CC0-1.0', 'CC-BY-4.0', 'ODbL-1.0', 'LicenseRef-Public-Domain', 'LicenseRef-Public-Domain-US'}


def compact(value):
    return json.dumps(value, ensure_ascii=False, sort_keys=True, separators=(',', ':'), allow_nan=False)


def digest(path):
    with path.open('rb') as stream:
        return hashlib.file_digest(stream, 'sha256').hexdigest()


def normalize_lemma(value):
    return ''.join(c for c in unicodedata.normalize('NFD', value).casefold() if unicodedata.category(c) != 'Mn').strip()


def base_strong(value):
    match = re.match(r'^([GH])(\d+)', value)
    if not match:
        raise ValueError(f'Invalid numeric lexical ID: {value}')
    return f'{match[1]}{int(match[2])}'


class Inputs:
    def __init__(self, args):
        self.web = args.web_pack_root.resolve() if args.web_pack_root else None
        self.scripture = args.scripture_root.resolve() if args.scripture_root else None
        self.study = args.study_root.resolve() if args.study_root else None
        self.visual = args.visual_root.resolve() if args.visual_root else None
        self.hashes = {}
        self.expected_hashes = {}
        self.manifests = {}
        self.sources = {}
        self.reports = {}
        self.catalog_metadata = {}
        if self.web:
            self.mode = 'committed-web-pack-v1'
            data = self.web.parent
            for path in [data / 'sources.json', data / 'sources.lock.json', *sorted((data / 'provenance').glob('*.json'))]:
                self.add_manifest(path, f'data/{path.relative_to(data)}')
            for path in sorted((data / 'reports').glob('*.json')):
                self.reports[path.stem] = self.read(path, f'data/reports/{path.name}')
            for source in self.manifests['data/sources.json']['sources']:
                for item in source.get('files', []):
                    self.expected_hashes[(data.parent / item['path']).resolve()] = item['sha256']
            self.books = self.read(self.web / 'books.json', 'packs/books.json')
            for filename in ['catalog.json', 'canon.json']:
                path = self.web / filename
                if path.exists():
                    self.catalog_metadata[filename.removesuffix('.json')] = self.read(path, f'packs/{filename}')
        else:
            self.mode = 'frozen-source-packs-v1'
            for name, root, filename in [('scripture', self.scripture, 'sources-manifest.json'), ('study', self.study, 'manifest.json'), ('visual', self.visual, 'sources.json')]:
                self.add_manifest(root / filename, f'{name}/{filename}')
            self.books = self.read(self.scripture / 'normalized/books.json', 'scripture/normalized/books.json')
            for name, root, filename in [('scripture', self.scripture, 'alignment-validation.json'), ('scripture', self.scripture, 'translation-validation.json'), ('study', self.study, 'commentary-gaps.json')]:
                self.reports[filename] = self.read(root / 'normalized' / filename, f'{name}/normalized/{filename}')
        self.book_ids = {book['slug']: book['order'] for book in self.books}
        self.book_names = {book['name']: book['slug'] for book in self.books}
        self.book_names.update({'Psalm': 'psalms', 'Song of Solomon': 'song-of-songs'})
        for source in self.sources.values():
            if source['license'] not in ALLOWED_LICENSES:
                raise ValueError(f'Unapproved license: {source["id"]}: {source["license"]}')
        if len(self.books) != 66:
            raise ValueError('Expected 66 canonical books')

    def read(self, path, label):
        raw = path.read_bytes()
        sha = hashlib.sha256(raw).hexdigest()
        if path.resolve() in self.expected_hashes and sha != self.expected_hashes[path.resolve()]:
            raise ValueError(f'Input hash differs from source manifest: {label}')
        previous = self.hashes.get(label)
        if previous and previous['sha256'] != sha:
            raise ValueError(f'Input changed during build: {label}')
        self.hashes[label] = {'sha256': sha, 'bytes': len(raw)}
        return json.loads(raw)

    def add_manifest(self, path, label):
        value = self.read(path, label)
        self.manifests[label] = value
        records = list(value) if isinstance(value, list) else list(value.get('sources', value.get('files', [])))
        if isinstance(value, dict):
            records += value.get('datasets', [])
        for source in records:
            if not isinstance(source, dict) or not source.get('license') or not source.get('id'):
                continue
            existing = self.sources.get(source['id'])
            if existing is None or label == 'data/sources.json':
                self.sources[source['id']] = source

    def chapter(self, kind, book, chapter, translation=None):
        slug = book['slug']
        if self.web:
            relative = f'translations/{translation.lower()}/{slug}/{chapter}.json' if kind == 'translations' else f'{kind}/{slug}/{chapter}.json'
            return self.read(self.web / relative, f'packs/{relative}')
        if kind == 'translations':
            root, relative = self.scripture, f'normalized/chapters/{translation.lower()}/{slug}/{chapter}.json'
            name = 'scripture'
        elif kind == 'language':
            root, relative, name = self.scripture, f'normalized/alignments/{slug}/{chapter}.json', 'scripture'
        else:
            root, relative, name = self.study, f'normalized/{kind}/{book["order"]}/{chapter}.json', 'study'
        return self.read(root / relative, f'{name}/{relative}')

    def catalog(self, kind, osm=False):
        if self.web:
            relative = ('places/places-osm.json' if osm else 'places/places.json') if kind == 'places' else f'{kind}.json'
            return self.read(self.web / relative, f'packs/{relative}')
        relative = ('normalized/places-osm.json' if osm else 'normalized/places.json') if kind == 'places' else f'normalized/{kind}.json'
        return self.read(self.visual / relative, f'visual/{relative}')

    def lexicon(self):
        if self.web:
            groups = {}
            for language in ['greek', 'hebrew']:
                relative = f'lexicon/{language}.json'
                groups.update(self.read(self.web / relative, f'packs/{relative}'))
            entries = [entry for key in sorted(groups) for entry in groups[key]['entries']]
            return entries, groups
        entries = self.read(self.scripture / 'normalized/lexicon.json', 'scripture/normalized/lexicon.json')
        groups = {entry['strong']: {'id': entry['strong']} for entry in entries}
        return entries, groups

    def slug(self, reference):
        if isinstance(reference, str):
            return reference if reference in self.book_ids else self.book_names[reference]
        return reference.get('bookSlug') or self.book_names[reference['book']]


SCHEMA = '''
CREATE TABLE metadata(key TEXT PRIMARY KEY,value TEXT NOT NULL) WITHOUT ROWID;
CREATE TABLE source_manifests(id TEXT PRIMARY KEY,sha256 TEXT NOT NULL,manifest_json TEXT NOT NULL) WITHOUT ROWID;
CREATE TABLE sources(id TEXT PRIMARY KEY,license TEXT NOT NULL,attribution TEXT,license_url TEXT,source_url TEXT,source_sha256 TEXT,metadata_json TEXT NOT NULL) WITHOUT ROWID;
CREATE TABLE books(id INTEGER PRIMARY KEY,slug TEXT NOT NULL UNIQUE,name TEXT NOT NULL,usfm_code TEXT NOT NULL,testament TEXT NOT NULL,chapter_count INTEGER NOT NULL);
CREATE TABLE chapters(book_id INTEGER NOT NULL,chapter INTEGER NOT NULL,verse_count INTEGER NOT NULL,PRIMARY KEY(book_id,chapter),FOREIGN KEY(book_id) REFERENCES books(id)) WITHOUT ROWID;
CREATE TABLE verse_keys(id INTEGER PRIMARY KEY,book_id INTEGER NOT NULL,chapter INTEGER NOT NULL,verse INTEGER NOT NULL,UNIQUE(book_id,chapter,verse),FOREIGN KEY(book_id,chapter) REFERENCES chapters(book_id,chapter));
CREATE TABLE translations(id TEXT PRIMARY KEY,name TEXT NOT NULL,source_id TEXT NOT NULL,FOREIGN KEY(source_id) REFERENCES sources(id)) WITHOUT ROWID;
CREATE TABLE verse_text(translation_id TEXT NOT NULL,verse_id INTEGER NOT NULL,text TEXT NOT NULL,source_id TEXT NOT NULL,metadata_json TEXT NOT NULL,PRIMARY KEY(translation_id,verse_id),FOREIGN KEY(translation_id) REFERENCES translations(id),FOREIGN KEY(verse_id) REFERENCES verse_keys(id),FOREIGN KEY(source_id) REFERENCES sources(id)) WITHOUT ROWID;
CREATE TABLE lexical_groups(id TEXT PRIMARY KEY,language TEXT NOT NULL,original_strongs_range INTEGER NOT NULL,metadata_json TEXT NOT NULL) WITHOUT ROWID;
CREATE TABLE lexical_entries(id TEXT PRIMARY KEY,group_id TEXT NOT NULL,lemma TEXT NOT NULL,normalized_lemma TEXT NOT NULL,transliteration TEXT NOT NULL,gloss TEXT NOT NULL,definition TEXT NOT NULL,source_id TEXT NOT NULL,metadata_json TEXT NOT NULL,FOREIGN KEY(group_id) REFERENCES lexical_groups(id),FOREIGN KEY(source_id) REFERENCES sources(id)) WITHOUT ROWID;
CREATE TABLE morphology(language TEXT NOT NULL,code TEXT NOT NULL,description TEXT NOT NULL,source_id TEXT NOT NULL,PRIMARY KEY(language,code),FOREIGN KEY(source_id) REFERENCES sources(id)) WITHOUT ROWID;
CREATE TABLE tokens(id TEXT PRIMARY KEY,corpus TEXT NOT NULL,translation_id TEXT,verse_id INTEGER,book_id INTEGER NOT NULL,chapter INTEGER NOT NULL,verse INTEGER NOT NULL,english_order REAL,source_order REAL NOT NULL,original TEXT NOT NULL,transliteration TEXT NOT NULL,english TEXT NOT NULL,english_start INTEGER,english_end INTEGER,morphology TEXT NOT NULL,language TEXT NOT NULL,source_id TEXT NOT NULL,source_ids_json TEXT NOT NULL,lemmas_json TEXT NOT NULL,gap TEXT,payload_format TEXT NOT NULL,payload_json TEXT NOT NULL,FOREIGN KEY(verse_id) REFERENCES verse_keys(id),FOREIGN KEY(source_id) REFERENCES sources(id)) WITHOUT ROWID;
CREATE TABLE token_lexical_ids(token_id TEXT NOT NULL,lexical_id TEXT NOT NULL,kind TEXT NOT NULL,corpus TEXT NOT NULL,verse_id INTEGER,source_id TEXT NOT NULL,PRIMARY KEY(token_id,lexical_id,kind),FOREIGN KEY(token_id) REFERENCES tokens(id),FOREIGN KEY(source_id) REFERENCES sources(id)) WITHOUT ROWID;
CREATE TABLE lemma_postings(normalized_lemma TEXT NOT NULL,token_id TEXT NOT NULL,lemma TEXT NOT NULL,corpus TEXT NOT NULL,verse_id INTEGER,source_id TEXT NOT NULL,PRIMARY KEY(normalized_lemma,token_id),FOREIGN KEY(token_id) REFERENCES tokens(id),FOREIGN KEY(source_id) REFERENCES sources(id)) WITHOUT ROWID;
CREATE TABLE cross_references(id INTEGER PRIMARY KEY,from_verse_id INTEGER NOT NULL,start_verse_id INTEGER NOT NULL,end_verse_id INTEGER NOT NULL,votes INTEGER NOT NULL,source_id TEXT NOT NULL,provenance_json TEXT NOT NULL,FOREIGN KEY(from_verse_id) REFERENCES verse_keys(id),FOREIGN KEY(start_verse_id) REFERENCES verse_keys(id),FOREIGN KEY(end_verse_id) REFERENCES verse_keys(id),FOREIGN KEY(source_id) REFERENCES sources(id));
CREATE TABLE commentary_chapters(book_id INTEGER NOT NULL,chapter INTEGER NOT NULL,introduction_json TEXT NOT NULL,source_id TEXT NOT NULL,PRIMARY KEY(book_id,chapter),FOREIGN KEY(source_id) REFERENCES sources(id)) WITHOUT ROWID;
CREATE TABLE commentary_sections(id TEXT PRIMARY KEY,book_id INTEGER NOT NULL,chapter INTEGER NOT NULL,start_verse INTEGER NOT NULL,end_verse INTEGER NOT NULL,start_verse_id INTEGER NOT NULL,end_verse_id INTEGER NOT NULL,title TEXT NOT NULL,headings_json TEXT NOT NULL,paragraphs_json TEXT NOT NULL,body TEXT NOT NULL,source_id TEXT NOT NULL,FOREIGN KEY(start_verse_id) REFERENCES verse_keys(id),FOREIGN KEY(end_verse_id) REFERENCES verse_keys(id),FOREIGN KEY(source_id) REFERENCES sources(id)) WITHOUT ROWID;
CREATE TABLE places(id TEXT PRIMARY KEY,name TEXT NOT NULL,slug TEXT NOT NULL,latitude REAL,longitude REAL,confidence_score REAL,confidence_label TEXT,license TEXT NOT NULL,source_id TEXT NOT NULL,metadata_json TEXT NOT NULL,FOREIGN KEY(source_id) REFERENCES sources(id)) WITHOUT ROWID;
CREATE TABLE place_references(place_id TEXT NOT NULL,reference_number INTEGER NOT NULL,verse_id INTEGER,book_id INTEGER,chapter INTEGER,verse INTEGER,source_id TEXT NOT NULL,reference_json TEXT NOT NULL,PRIMARY KEY(place_id,reference_number),FOREIGN KEY(place_id) REFERENCES places(id),FOREIGN KEY(verse_id) REFERENCES verse_keys(id),FOREIGN KEY(source_id) REFERENCES sources(id)) WITHOUT ROWID;
CREATE TABLE artwork(id TEXT PRIMARY KEY,title TEXT NOT NULL,artist TEXT NOT NULL,date TEXT,image_path TEXT NOT NULL,license TEXT NOT NULL,source_id TEXT NOT NULL,metadata_json TEXT NOT NULL,FOREIGN KEY(source_id) REFERENCES sources(id)) WITHOUT ROWID;
CREATE TABLE artwork_passages(artwork_id TEXT NOT NULL,reference_number INTEGER NOT NULL,book_id INTEGER NOT NULL,chapter INTEGER NOT NULL,start_verse INTEGER NOT NULL,end_verse INTEGER NOT NULL,relation TEXT NOT NULL,source_id TEXT NOT NULL,PRIMARY KEY(artwork_id,reference_number),FOREIGN KEY(artwork_id) REFERENCES artwork(id),FOREIGN KEY(source_id) REFERENCES sources(id)) WITHOUT ROWID;
CREATE TABLE maps(id TEXT PRIMARY KEY,title TEXT NOT NULL,asset_path TEXT NOT NULL,license TEXT NOT NULL,source_id TEXT NOT NULL,metadata_json TEXT NOT NULL,FOREIGN KEY(source_id) REFERENCES sources(id)) WITHOUT ROWID;
CREATE TABLE external_companions(id TEXT PRIMARY KEY,logical_filename TEXT NOT NULL,license TEXT NOT NULL,sha256 TEXT NOT NULL,metadata_json TEXT NOT NULL) WITHOUT ROWID;
CREATE INDEX tokens_by_reference ON tokens(book_id,chapter,verse,corpus,english_order);
CREATE INDEX tokens_by_source_order ON tokens(book_id,chapter,verse,corpus,source_order);
CREATE INDEX lexical_entries_by_group ON lexical_entries(group_id,id);
CREATE INDEX lexical_entries_by_lemma ON lexical_entries(normalized_lemma,id);
CREATE INDEX lexical_postings_by_id ON token_lexical_ids(lexical_id,corpus,verse_id,token_id);
CREATE INDEX lemma_postings_by_token ON lemma_postings(token_id,normalized_lemma);
CREATE INDEX cross_references_by_source ON cross_references(from_verse_id,votes DESC,start_verse_id,end_verse_id);
CREATE INDEX cross_references_by_target ON cross_references(start_verse_id,end_verse_id);
CREATE INDEX commentary_by_range ON commentary_sections(book_id,chapter,start_verse,end_verse);
CREATE INDEX place_references_by_verse ON place_references(verse_id,place_id);
CREATE INDEX place_references_by_chapter ON place_references(book_id,chapter,verse,place_id);
CREATE INDEX places_by_coordinates ON places(latitude,longitude);
CREATE INDEX artwork_by_passage ON artwork_passages(book_id,chapter,start_verse,end_verse);
CREATE VIEW chapter_text AS SELECT t.translation_id,b.slug AS book,v.chapter,v.verse,t.text,t.source_id,t.metadata_json FROM verse_text t JOIN verse_keys v ON v.id=t.verse_id JOIN books b ON b.id=v.book_id;
'''


def add_metadata(connection, values):
    connection.executemany('INSERT OR REPLACE INTO metadata VALUES (?,?)', [(key, compact(value)) for key, value in sorted(values.items())])


def new_database(path, inputs, version, kind):
    connection = sqlite3.connect(path)
    connection.execute('PRAGMA page_size=4096')
    connection.execute('PRAGMA encoding="UTF-8"')
    connection.execute('PRAGMA auto_vacuum=NONE')
    connection.execute('PRAGMA journal_mode=DELETE')
    connection.execute('PRAGMA synchronous=FULL')
    connection.execute('PRAGMA cache_size=-65536')
    connection.execute('PRAGMA foreign_keys=ON')
    connection.execute(f'PRAGMA application_id={APPLICATION_ID}')
    connection.execute(f'PRAGMA user_version={SCHEMA_VERSION}')
    connection.executescript(SCHEMA)
    add_metadata(connection, {'schema_version': SCHEMA_VERSION, 'pack_version': version, 'kind': kind, 'input_mode': inputs.mode, 'canonical_grid': 'KJV-66-31102', 'licensing': 'Collection of separately identified sources. Data licenses remain attached to source_id records; application code license does not license the data.', 'sqlite_version': sqlite3.sqlite_version, 'web_pack_metadata': inputs.catalog_metadata})
    for key, manifest in sorted(inputs.manifests.items()):
        raw = compact(manifest)
        connection.execute('INSERT INTO source_manifests VALUES (?,?,?)', (key, hashlib.sha256(raw.encode()).hexdigest(), raw))
    for key, source in sorted(inputs.sources.items()):
        source_url = source.get('sourceUrl') or source.get('url') or source.get('sourceHome')
        connection.execute('INSERT INTO sources VALUES (?,?,?,?,?,?,?)', (key, source['license'], source.get('attribution') or source.get('credit'), source.get('licenseUrl'), source_url, source.get('sha256') or source.get('upstream', {}).get('sha256'), compact(source)))
    for book in inputs.books:
        connection.execute('INSERT INTO books VALUES (?,?,?,?,?,?)', (book['order'], book['slug'], book['name'], book['code'], book['testament'], book['chapters']))
    return connection


def canonical_grid(connection, inputs):
    grid = {}
    counter = 0
    for book in inputs.books:
        for chapter in range(1, book['chapters'] + 1):
            data = inputs.chapter('translations', book, chapter, 'KJV')
            connection.execute('INSERT INTO chapters VALUES (?,?,?)', (book['order'], chapter, len(data['verses'])))
            for verse in data['verses']:
                counter += 1
                key = (book['order'], chapter, verse['verse'])
                grid[key] = counter
                connection.execute('INSERT INTO verse_keys VALUES (?,?,?,?)', (counter, *key))
    if counter != 31102:
        raise ValueError(f'Unexpected canonical verse count: {counter}')
    return grid


def insert_translations(connection, inputs, grid):
    names = {'BSB': 'Berean Standard Bible', 'KJV': 'King James Version', 'WEB': 'World English Bible'}
    source_ids = {'BSB': 'bsb-text', 'KJV': 'kjv-usfx', 'WEB': 'web-usfx'}
    for translation, name in names.items():
        source = source_ids[translation]
        connection.execute('INSERT INTO translations VALUES (?,?,?)', (translation, name, source))
        count = 0
        for book in inputs.books:
            for chapter in range(1, book['chapters'] + 1):
                data = inputs.chapter('translations', book, chapter, translation)
                values = []
                for verse in data['verses']:
                    key = (book['order'], chapter, verse['verse'])
                    metadata = {k: v for k, v in verse.items() if k not in {'verse', 'text'}}
                    values.append((translation, grid[key], verse['text'], source, compact(metadata)))
                    count += 1
                connection.executemany('INSERT INTO verse_text VALUES (?,?,?,?,?)', values)
        if count != 31102:
            raise ValueError(f'Incomplete translation: {translation}: {count}')


def insert_lexicon(connection, inputs):
    entries, groups = inputs.lexicon()
    by_id = {entry['id']: entry for entry in entries}
    if len(by_id) != len(entries):
        raise ValueError('Duplicate lexical entry IDs')
    for key, group in sorted(groups.items()):
        number = int(key[1:])
        connection.execute('INSERT INTO lexical_groups VALUES (?,?,?,?)', (key, 'greek' if key[0] == 'G' else 'hebrew', int(number <= (5624 if key[0] == 'G' else 8674)), compact({k: v for k, v in group.items() if k != 'entries'})))
    for entry in sorted(entries, key=lambda item: item['id']):
        connection.execute('INSERT INTO lexical_entries VALUES (?,?,?,?,?,?,?,?,?)', (entry['id'], entry['strong'], entry['lemma'], normalize_lemma(entry['lemma']), entry['transliteration'], entry['gloss'], entry['definition'], entry['sourceId'], compact(entry)))
    if len(by_id) != 22717:
        raise ValueError(f'Unexpected lexical entry count: {len(by_id)}')
    return by_id, groups


def insert_language(connection, inputs, grid, lexical_entries, groups):
    if inputs.web:
        morphology = inputs.read(inputs.web / 'language/morphology.json', 'packs/language/morphology.json')
        for key, description in sorted(morphology.items()):
            language, code = key.split(':', 1)
            connection.execute('INSERT INTO morphology VALUES (?,?,?,?)', (language, code, description, 'bsb-tables'))
    else:
        morphology = {}
    for book in inputs.books:
        for chapter in range(1, book['chapters'] + 1):
            data = inputs.chapter('language', book, chapter)
            token_values = []
            id_values = []
            lemma_values = []
            for verse in data['verses']:
                verse_id = grid[(book['order'], chapter, verse['verse'])]
                for item in verse['tokens']:
                    if inputs.web:
                        if len(item) != 14:
                            raise ValueError('Unknown compact token tuple format')
                        order, source_order, original, transliteration, code, strongs, english, start, end, extended, supplied, gap, language, footnote = item
                        token_id = f'{book["slug"]}.{chapter}.{verse["verse"]}.bsb-{order}'
                        raw = item
                        payload_format = 'web-tuple-v1'
                    else:
                        token_id = item['id']; order = item['englishOrder']; source_order = item['sourceOrder']; original = item['original']; transliteration = item['transliteration']; code = item['morphology']; strongs = item['strongs']; english = item.get('englishDisplay', item['english']); start = item.get('englishStart'); end = item.get('englishEnd'); extended = item.get('extendedStrongs', []); language = item['language']; raw = item; payload_format = 'source-object-v1'
                        gap = 'missing-exact-lexicon-entry' if item.get('stepLexiconGap') else None if extended else 'ambiguous-or-missing-step-join'
                        morphology[(language, code)] = item['morphologyDescription']
                    lex_source = 'step-tbesg' if language == 'greek' else 'step-tbesh'
                    sources = ['bsb-tables']
                    if extended or (not inputs.web and item.get('lexiconIds')):
                        sources.append(lex_source)
                    if extended:
                        sources.append('step-original-language' if inputs.web else 'step-tagnt' if language == 'greek' else 'step-tahot')
                    if any(identifier not in lexical_entries for identifier in extended):
                        raise ValueError(f'Unknown exact extended lexical ID: {token_id}')
                    lemmas = sorted(set(lexical_entries[identifier]['lemma'] for identifier in extended))
                    for source_id in sources:
                        if source_id not in inputs.sources:
                            raise ValueError(f'Missing source record {source_id}')
                    token_values.append((token_id, 'bsb', 'BSB', verse_id, book['order'], chapter, verse['verse'], order, source_order, original, transliteration, english, start, end, code, language, 'bsb-tables', compact(sources), compact(lemmas), gap, payload_format, compact(raw)))
                    for identifier in strongs:
                        if identifier not in groups:
                            raise ValueError(f'Unknown numeric lexical group: {identifier}')
                        id_values.append((token_id, identifier, 'numeric', 'bsb', verse_id, 'bsb-tables'))
                    for identifier in extended:
                        id_values.append((token_id, identifier, 'verified-extended', 'bsb', verse_id, lex_source))
                    seen_lemmas = set()
                    for lemma in lemmas:
                        normalized = normalize_lemma(lemma)
                        if normalized in seen_lemmas:
                            continue
                        seen_lemmas.add(normalized)
                        lemma_values.append((normalized, token_id, lemma, 'bsb', verse_id, lex_source))
            connection.executemany('INSERT INTO tokens VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)', token_values)
            connection.executemany('INSERT INTO token_lexical_ids VALUES (?,?,?,?,?,?)', id_values)
            connection.executemany('INSERT INTO lemma_postings VALUES (?,?,?,?,?,?)', lemma_values)
    if not inputs.web:
        for (language, code), description in sorted(morphology.items()):
            connection.execute('INSERT INTO morphology VALUES (?,?,?,?)', (language, code, description, 'bsb-tables'))


def insert_study(connection, inputs, grid):
    xref_id = 0
    for book in inputs.books:
        for chapter in range(1, book['chapters'] + 1):
            xrefs = inputs.chapter('crossrefs', book, chapter)
            values = []
            for from_verse, refs in sorted(xrefs['verses'].items(), key=lambda pair: int(pair[0])):
                origin = grid[(book['order'], chapter, int(from_verse))]
                for reference in refs:
                    if inputs.web:
                        start_book, start_chapter, start_verse, end_book, end_chapter, end_verse, votes = reference
                        provenance = {}
                    else:
                        start, end, votes = reference['start'], reference['end'], reference['votes']
                        start_book, start_chapter, start_verse = start['book'], start['chapter'], start['verse']
                        end_book, end_chapter, end_verse = end['book'], end['chapter'], end['verse']
                        provenance = {k: v for k, v in reference.items() if k not in {'start', 'end', 'votes'}}
                    xref_id += 1
                    values.append((xref_id, origin, grid[(start_book, start_chapter, start_verse)], grid[(end_book, end_chapter, end_verse)], votes, 'openbible-crossrefs', compact(provenance)))
            connection.executemany('INSERT INTO cross_references VALUES (?,?,?,?,?,?,?)', values)
            commentary = inputs.chapter('commentary', book, chapter)
            connection.execute('INSERT INTO commentary_chapters VALUES (?,?,?,?)', (book['order'], chapter, compact(commentary['introduction']), 'mhc'))
            for section in commentary['sections']:
                connection.execute('INSERT INTO commentary_sections VALUES (?,?,?,?,?,?,?,?,?,?,?,?)', (section['id'], book['order'], chapter, section['startVerse'], section['endVerse'], grid[(book['order'], chapter, section['startVerse'])], grid[(book['order'], chapter, section['endVerse'])], section['title'], compact(section['headings']), compact(section['paragraphs']), '\n\n'.join(section['paragraphs']), 'mhc'))


def insert_places(connection, inputs, grid, osm=False):
    source_id = 'openbible-places-osm' if osm else 'openbible-places'
    values = inputs.catalog('places', osm=osm)
    unresolved = []
    for place in sorted(values, key=lambda item: item['id']):
        confidence = place.get('confidence', {})
        connection.execute('INSERT INTO places VALUES (?,?,?,?,?,?,?,?,?,?)', (place['id'], place['name'], place['slug'], place.get('latitude'), place.get('longitude'), confidence.get('score'), confidence.get('label'), place['license'], source_id, compact(place)))
        for number, reference in enumerate(place['references'], start=1):
            slug = inputs.slug(reference)
            key = (inputs.book_ids[slug], reference['chapter'], reference['verse'])
            verse_id = grid.get(key)
            if verse_id is None:
                unresolved.append({'place': place['id'], 'reference': reference})
            connection.execute('INSERT INTO place_references VALUES (?,?,?,?,?,?,?,?)', (place['id'], number, verse_id, *key, source_id, compact(reference)))
    add_metadata(connection, {'unresolved_place_references': unresolved})
    return len(values)


def insert_visuals(connection, inputs):
    curation_source = 'scholion-art-curation' if inputs.web else 'scholion-art'
    for art in sorted(inputs.catalog('art'), key=lambda item: item['id']):
        connection.execute('INSERT INTO artwork VALUES (?,?,?,?,?,?,?,?)', (art['id'], art['title'], art['artist'], art.get('date'), art['image'], art['license'], art['sourceId'], compact(art)))
        for number, reference in enumerate(art['passages'], start=1):
            slug = inputs.slug(reference)
            connection.execute('INSERT INTO artwork_passages VALUES (?,?,?,?,?,?,?,?)', (art['id'], number, inputs.book_ids[slug], reference['chapter'], reference['startVerse'], reference['endVerse'], reference['relation'], curation_source))
    for item in sorted(inputs.catalog('maps'), key=lambda row: row['id']):
        source = 'natural-earth' if inputs.web else 'natural-earth-map-' + item['id']
        connection.execute('INSERT INTO maps VALUES (?,?,?,?,?,?)', (item['id'], item['title'], item['file'], item['license'], source, compact(item)))


def validate(connection, main=True):
    integrity = connection.execute('PRAGMA integrity_check').fetchone()[0]
    if integrity != 'ok':
        raise ValueError(f'SQLite integrity failure: {integrity}')
    violations = connection.execute('PRAGMA foreign_key_check').fetchall()
    if violations:
        raise ValueError(f'Foreign key violations: {violations[:5]}')
    tables = ['books', 'chapters', 'verse_keys', 'translations', 'verse_text', 'lexical_groups', 'lexical_entries', 'tokens', 'token_lexical_ids', 'lemma_postings', 'cross_references', 'commentary_chapters', 'commentary_sections', 'places', 'place_references', 'artwork', 'artwork_passages', 'maps']
    counts = {table: connection.execute(f'SELECT COUNT(*) FROM {table}').fetchone()[0] for table in tables}
    if main:
        expected = {'books': 66, 'chapters': 1189, 'verse_keys': 31102, 'translations': 3, 'verse_text': 93306, 'lexical_groups': 19570, 'lexical_entries': 22717, 'tokens': 443626, 'cross_references': 344799, 'commentary_chapters': 1189, 'commentary_sections': 4249, 'places': 1322, 'artwork': 13, 'maps': 3}
        for table, count in expected.items():
            if counts[table] != count:
                raise ValueError(f'Incomplete table {table}: expected {count}, got {counts[table]}')
        if connection.execute("SELECT COUNT(*) FROM tokens WHERE source_order != CAST(source_order AS INTEGER)").fetchone()[0] < 1:
            raise ValueError('Fractional source order was lost')
        invalid_ranges = connection.execute("SELECT COUNT(*) FROM tokens t JOIN verse_text v ON v.verse_id=t.verse_id AND v.translation_id='BSB' WHERE t.english_start IS NOT NULL AND (t.english_start<0 OR t.english_end<=t.english_start OR lower(substr(v.text,t.english_start+1,t.english_end-t.english_start))<>lower(t.english))").fetchone()[0]
        if invalid_ranges:
            raise ValueError(f'Invalid English token ranges: {invalid_ranges}')
        for slug, chapter, verse in [('genesis', 1, 1), ('psalms', 23, 1), ('john', 1, 1), ('john', 3, 16)]:
            text = connection.execute('SELECT text FROM chapter_text WHERE translation_id=? AND book=? AND chapter=? AND verse=?', ('BSB', slug, chapter, verse)).fetchone()
            if not text or not text[0]:
                raise ValueError(f'Missing fixture: {slug} {chapter}:{verse}')
        logos = connection.execute("SELECT COUNT(*) FROM token_lexical_ids i JOIN tokens t ON t.id=i.token_id JOIN books b ON b.id=t.book_id WHERE i.lexical_id='G3056' AND i.kind='numeric' AND b.slug='john' AND t.chapter=1 AND t.verse=1").fetchone()[0]
        if logos != 3:
            raise ValueError(f'John 1:1 logos lookup differs: {logos}')
        if connection.execute("SELECT COUNT(*) FROM lemma_postings WHERE normalized_lemma=?", (normalize_lemma('λόγος'),)).fetchone()[0] < 300:
            raise ValueError('Greek lemma lookup is incomplete')
        if connection.execute('SELECT COUNT(*) FROM commentary_sections WHERE book_id=19 AND chapter=23 AND start_verse<=1 AND end_verse>=1').fetchone()[0] != 1:
            raise ValueError('Psalm 23 commentary range lookup failed')
        if connection.execute('SELECT COUNT(*) FROM cross_references WHERE votes<0').fetchone()[0] != 1192:
            raise ValueError('Cross-reference negative votes were lost')
    elif counts['places'] != 20:
        raise ValueError('Incomplete ODbL companion')
    return counts


def finalize(connection, path, inputs, counts):
    add_metadata(connection, {'counts': counts, 'source_reports': inputs.reports, 'input_files': {key: value for key, value in sorted(inputs.hashes.items())}})
    connection.commit()
    connection.execute('VACUUM')
    connection.close()
    with path.open('rb') as stream:
        os.fsync(stream.fileno())


def temporary_path(output):
    output.parent.mkdir(parents=True, exist_ok=True)
    descriptor, filename = tempfile.mkstemp(prefix=output.stem + '-building-', suffix='.sqlite', dir=output.parent)
    os.close(descriptor)
    return Path(filename)


def main():
    parser = argparse.ArgumentParser(description='Build a complete deterministic Scholion native SQLite collection.')
    parser.add_argument('--web-pack-root', type=Path)
    parser.add_argument('--scripture-root', type=Path)
    parser.add_argument('--study-root', type=Path)
    parser.add_argument('--visual-root', type=Path)
    parser.add_argument('--output', type=Path, required=True)
    parser.add_argument('--osm-output', type=Path)
    parser.add_argument('--pack-version', default='1.0.0')
    parser.add_argument('--force', action='store_true')
    args = parser.parse_args()
    if not args.web_pack_root and not (args.scripture_root and args.study_root and args.visual_root):
        parser.error('Provide --web-pack-root, or all three frozen source-pack roots.')
    if args.web_pack_root and any([args.scripture_root, args.study_root, args.visual_root]):
        parser.error('Choose one input mode; do not mix roots.')
    output = args.output.resolve()
    osm_output = (args.osm_output or output.parent / 'places-odbl.sqlite').resolve()
    if output == osm_output:
        parser.error('Main and ODbL companion output paths must differ.')
    if not args.force and any(p.exists() for p in [output, osm_output]):
        parser.error('Output exists; use --force for explicit replacement.')
    inputs = Inputs(args)
    main_path, osm_path = temporary_path(output), temporary_path(osm_output)
    osm = new_database(osm_path, inputs, args.pack_version, 'odbl-place-companion')
    osm_grid = canonical_grid(osm, inputs)
    insert_places(osm, inputs, osm_grid, osm=True)
    osm_counts = validate(osm, main=False)
    finalize(osm, osm_path, inputs, osm_counts)
    osm_sha = digest(osm_path)
    connection = new_database(main_path, inputs, args.pack_version, 'main')
    grid = canonical_grid(connection, inputs)
    insert_translations(connection, inputs, grid)
    entries, groups = insert_lexicon(connection, inputs)
    insert_language(connection, inputs, grid, entries, groups)
    insert_study(connection, inputs, grid)
    insert_places(connection, inputs, grid)
    insert_visuals(connection, inputs)
    connection.execute('INSERT INTO external_companions VALUES (?,?,?,?,?)', ('openbible-places-osm', 'places-odbl.sqlite', 'ODbL-1.0', osm_sha, compact({'placeCount': 20, 'attribution': 'OpenBible.info; © OpenStreetMap contributors.'})))
    counts = validate(connection)
    finalize(connection, main_path, inputs, counts)
    os.replace(osm_path, osm_output)
    os.replace(main_path, output)
    report = {'schemaVersion': SCHEMA_VERSION, 'packVersion': args.pack_version, 'sqliteVersion': sqlite3.sqlite_version, 'inputMode': inputs.mode, 'main': {'file': output.name, 'sha256': digest(output), 'bytes': output.stat().st_size, 'counts': counts}, 'odblCompanion': {'file': osm_output.name, 'sha256': osm_sha, 'bytes': osm_output.stat().st_size, 'counts': osm_counts}, 'sourceManifestCount': len(inputs.manifests), 'sourceRecordCount': len(inputs.sources), 'hashedInputFiles': len(inputs.hashes), 'checks': {'integrity': 'ok', 'foreignKeys': 'ok', 'canonicalFixtures': 'ok', 'allEnglishRanges': 'ok', 'fractionalSourceOrder': 'ok', 'strongAndLemmaLookups': 'ok', 'sourceVotePreservation': 'ok'}}
    output.with_suffix('.report.json').write_text(json.dumps(report, ensure_ascii=False, indent=2) + '\n')
    print(json.dumps(report, ensure_ascii=False, indent=2), flush=True)


if __name__ == '__main__':
    main()
