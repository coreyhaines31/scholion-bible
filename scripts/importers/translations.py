import argparse
import json
from pathlib import Path
from common import ROOT, copy_file, copy_json_tree, pin_downloads, register_source, write_json


def run(source_root):
    source_root = Path(source_root)
    source_manifest = json.loads((source_root / 'sources-manifest.json').read_text())['sources']
    sources = {row['id']: row for row in source_manifest}
    for row in sources.values():
        if row['id'].startswith('bsb-') or row['id'].startswith(('kjv-', 'web-')):
            row['license'] = 'Public Domain'
    books = json.loads((source_root / 'normalized/books.json').read_text())
    canonical = ROOT / 'data/packs/books.json'
    write_json(canonical, books)
    for translation, source_id in [('bsb', 'bsb-text'), ('kjv', 'kjv-usfx'), ('web', 'web-usfx')]:
        source = sources.get(source_id) or sources[translation + '-usfm']
        files = copy_json_tree(source_root / 'normalized/chapters' / translation, ROOT / 'data/packs/translations' / translation)
        assert len(files) == 1189, (translation, len(files))
        count = 0
        keys = set()
        for file in files:
            data = json.loads(file.read_text())
            for verse in data['verses']:
                key = (data['book'], data['chapter'], verse['verse'])
                assert key not in keys, key
                keys.add(key)
                count += 1
        assert count == 31102, (translation, count)
        if translation == 'bsb':
            files.append(canonical)
        register_source(source, files)
    report = copy_file(source_root / 'normalized/translation-validation.json', ROOT / 'data/reports/translations.json')
    copy_file(source_root / 'normalize-translations.py', ROOT / 'scripts/importers/normalize-translations.py')
    copy_file(source_root / 'validate-translations.py', ROOT / 'scripts/importers/validate-translations.py')
    pin_downloads([row for row in source_manifest if row['id'].startswith(('bsb-', 'kjv-', 'web-'))])
    print(f'Imported 93,306 verse positions across 3,567 chapters. Report: {report.relative_to(ROOT)}')


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('source_pack')
    run(parser.parse_args().source_pack)
