import argparse
import json
from pathlib import Path
from common import ROOT, copy_file, register_source, write_json


def run(source_root, kind):
    source_root = Path(source_root)
    books = json.loads((ROOT / 'data/packs/books.json').read_text())
    sources = json.loads((source_root / 'manifest.json').read_text())
    source_id = 'openbible-crossrefs' if kind == 'crossrefs' else 'mhc'
    source = next(row for row in sources if row['id'] == source_id).copy()
    if source['license'] == 'Public-Domain':
        source['license'] = 'Public Domain'
    paths = []
    count = 0
    for file in sorted((source_root / 'normalized' / kind).glob('*/*.json')):
        data = json.loads(file.read_text())
        book = books[data['book'] - 1]
        if kind == 'crossrefs':
            verses = {}
            for verse, refs in data['verses'].items():
                verses[verse] = [[row['start']['book'], row['start']['chapter'], row['start']['verse'], row['end']['book'], row['end']['chapter'], row['end']['verse'], row['votes']] for row in refs]
                count += len(refs)
            data = {'book': book['slug'], 'chapter': data['chapter'], 'verses': verses}
        else:
            data['book'] = book['slug']
            count += len(data['sections'])
        target = ROOT / 'data/packs' / kind / book['slug'] / file.name
        write_json(target, data)
        paths.append(target)
    assert len(paths) == 1189, len(paths)
    assert count == (344799 if kind == 'crossrefs' else 4249), count
    register_source(source, paths)
    copy_file(source_root / 'report.json', ROOT / 'data/reports/study-sources.json')
    write_json(ROOT / 'data/provenance/study.json', sources)
    importer = (source_root / 'import_study.py').read_text()
    importer = importer.replace('def main():\n    parser', 'def main():\n    global ROOT\n    parser')
    importer = importer.replace("parser.add_argument('--fetch'", "parser.add_argument('--root', type=Path, default=ROOT)\n    parser.add_argument('--fetch'")
    importer = importer.replace('options = parser.parse_args()', 'options = parser.parse_args()\n    ROOT = options.root.resolve()')
    (ROOT / 'scripts/importers/import-study-source.py').write_text(importer)
    print(f'Imported {count:,} {kind} records in {len(paths):,} chapters')


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('source_pack')
    parser.add_argument('kind', choices=['crossrefs', 'commentary'])
    args = parser.parse_args()
    run(args.source_pack, args.kind)
