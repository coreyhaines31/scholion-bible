import argparse
import hashlib
import json
from pathlib import Path
from common import ROOT, copy_file, register_source, write_json


def run(source_root):
    source_root = Path(source_root)
    works = json.loads((source_root / 'normalized/art.json').read_text())
    records = json.loads((source_root / 'sources.json').read_text())['files']
    books = json.loads((ROOT / 'data/packs/books.json').read_text())
    by_name = {book['name']: book['slug'] for book in books}
    by_name.update({'Psalm': 'psalms', 'Song of Solomon': 'song-of-songs'})
    curation = {}
    for work in works:
        file = source_root / work['image']
        assert hashlib.sha256(file.read_bytes()).hexdigest() == work['sha256'], work['id']
        assert work['license'] in ['Public-Domain', 'CC0-1.0'], work['license']
        work['license'] = 'Public Domain' if work['license'] == 'Public-Domain' else work['license']
        for passage in work['passages']:
            passage['bookSlug'] = by_name[passage['book']]
            assert passage['relation'] in ['scene', 'thematic']
        curation[work['id']] = work['passages']
        target = copy_file(file, ROOT / 'apps/web/public' / work['image'])
        record = next(row for row in records if row['file'] == work['image']).copy()
        record.update(id=work['sourceId'], title=work['artist'] + ' · ' + work['title'], license=work['license'], attribution=work['credit'], sourceUrl=work['sourceUrl'], licenseUrl=work['licenseUrl'])
        register_source(record, [target])
    path = ROOT / 'data/packs/art.json'
    write_json(path, works)
    write_json(ROOT / 'data/curation/art.json', curation)
    register_source({'id': 'scholion-art-curation', 'title': 'Scholion Bible passage-to-art curation', 'license': 'CC-BY-4.0', 'url': 'https://github.com/coreyhaines31/scholion-bible', 'attribution': 'Scholion Bible. Passage associations and curation are CC BY 4.0; the underlying artworks retain their own separately listed licenses.', 'licenseUrl': 'https://creativecommons.org/licenses/by/4.0/', 'fetchedAt': '2026-12-06'}, [path])
    print(f'Imported {len(works)} verified local artworks; scene and thematic associations remain explicit')


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('source_pack')
    run(parser.parse_args().source_pack)
