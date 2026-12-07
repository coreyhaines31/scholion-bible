import argparse
import hashlib
import json
from pathlib import Path
import tempfile

from common import ROOT, append_source_files, pin_downloads, register_source, write_json
from english_books import all_books, edition_books
from english_loader import acquire, load
from english_normalize import normalize


def wording_hash(data):
    rows = [[book['code'], chapter, row['anchor'], row['text']] for book in data for chapter, verses in book['chapters'].items() for row in verses]
    return hashlib.sha256(json.dumps(rows, ensure_ascii=False, separators=(',', ':')).encode()).hexdigest()


def run(cache):
    pack = ROOT / 'data/packs'
    canon = json.loads((pack / 'canon.json').read_text())
    definitions = all_books(canon)
    by_code = {b['code']: b for b in definitions}
    catalog = {}
    for ident, title, source_id in [('bsb', 'Berean Standard Bible', 'bsb-text'), ('web', 'World English Bible', 'web-usfx'), ('kjv', 'King James Version', 'kjv-usfx')]:
        catalog[ident] = {'id': ident, 'title': title, 'abbreviation': ident.upper(), 'books': canon, 'referenceSystem': 'kjv', 'license': 'Public Domain', 'sourceId': source_id, 'draft': False, 'mappingNotes': [], 'chapterCount': 1189, 'verseCount': 31102}
    sources = json.loads((Path(__file__).with_name('english-sources.json')).read_text())
    pins = []
    with tempfile.TemporaryDirectory(prefix='scholion-sword-') as scratch:
        for source in sources:
            ident = source['id']
            path = acquire(source, cache)
            data, notice = load(source, path, canon, scratch)
            assert data and len({b['code'] for b in data}) == len(data), ident
            original_hash = wording_hash(data)
            system, mappings = normalize(data, source, canon)
            files, corpus = [], []
            for book in data:
                definition = by_code[book['code']]
                for chapter, verses in book['chapters'].items():
                    anchors = [v['anchor'] for v in verses]
                    assert len(anchors) == len(set(anchors)), (ident, book['code'], chapter)
                    output = pack / f'translations/{ident}/{definition["slug"]}/{chapter}.json'
                    write_json(output, {'book': definition['slug'], 'chapter': chapter, 'translation': ident, 'verses': verses})
                    files.append(output)
                    for verse in verses:
                        if verse['text']:
                            corpus.append({'book': definition['order'], 'chapter': chapter, 'verse': verse['verse'], 'anchor': verse['anchor'], 'label': verse.get('label', verse['anchor']), 'text': verse['text']})
            search = pack / f'search/{ident}.json'
            write_json(search, corpus)
            files.append(search)
            source_id = 'english-' + ident
            entry = {'id': ident, 'title': source['title'], 'abbreviation': source['abbreviation'], 'books': edition_books(data, definitions), 'referenceSystem': system, 'license': source['license'], 'sourceId': source_id, 'sourceHome': source['sourceHome'], 'version': source.get('version', ''), 'draft': source.get('draft', False), 'mappingNotes': mappings, 'chapterCount': sum(len(b['chapters']) for b in data), 'verseCount': len(corpus)}
            catalog[ident] = entry
            credit = pack / f'editions/{ident}.json'
            write_json(credit, {**entry, 'attribution': source['attribution'], 'licenseUrl': source['licenseUrl'], 'notice': notice, 'downloadUrl': source['downloadUrl'], 'upstreamSha256': source['sha256'], 'fetchedAt': source['fetchedAt'], 'processing': 'format-only' if source['license'] == 'CC-BY-ND-4.0' else 'Format conversion; explicit verse mappings are listed above.'})
            files.append(credit)
            manifest_source = {**source, 'id': source_id, 'sourceUrl': source['downloadUrl'], 'notes': 'Self-hosted source text; edition-specific coverage and numbering. See the edition notice for conversion details.'}
            if source['license'] == 'CC-BY-ND-4.0':
                assert wording_hash(data) == original_hash, 'ND wording or coordinates changed'
                manifest_source.update(processing='format-only', sourceWordingSha256=original_hash, wordingSha256=wording_hash(data))
            register_source(manifest_source, files)
            pins.append({**manifest_source, 'file': 'raw/english/' + path.name})
            print(f'{ident}: {len(data)} books, {entry["chapterCount"]} chapters, {entry["verseCount"]} text rows; {system}', flush=True)
    catalog_path = pack / 'editions.json'
    definitions_path = pack / 'edition-books.json'
    write_json(catalog_path, catalog)
    write_json(definitions_path, definitions)
    register_source({'id': 'scholion-edition-catalog', 'title': 'Scholion English edition catalog', 'license': 'CC-BY-4.0', 'sourceHome': 'https://github.com/coreyhaines31/scholion-bible', 'attribution': 'Scholion Bible. Edition coverage and source metadata, CC BY 4.0.', 'fetchedAt': '2026-12-07'}, [catalog_path, definitions_path])
    annotations = pack / 'search/annotations.json'
    write_json(annotations, [{k: v for k, v in row.items() if k in ['book', 'chapter', 'verse', 'strongs', 'lemmas']} for row in json.loads((pack / 'search/bsb.json').read_text())])
    append_source_files('step-original-language', [annotations])
    pin_downloads(pins)
    print(f'Catalog: {len(catalog)} English editions')


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('--cache', type=Path, default=ROOT / 'data/raw/english')
    run(parser.parse_args().cache)
