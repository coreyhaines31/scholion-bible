import argparse
import json
from pathlib import Path
from common import ROOT, copy_file, pin_downloads, register_source, write_json


def run(source_root):
    source_root = Path(source_root)
    sources = json.loads((source_root / 'sources-manifest.json').read_text())['sources']
    morphology = {}
    files = []
    count = 0
    for file in sorted((source_root / 'normalized/alignments').rglob('*.json')):
        data = json.loads(file.read_text())
        verses = []
        for verse in data['verses']:
            rows = []
            for token in verse['tokens']:
                language = token['language']
                code = token.get('morphology', '')
                morphology[language + ':' + code] = token.get('morphologyDescription', code)
                rows.append([
                    token['englishOrder'], token['sourceOrder'], token.get('original', ''),
                    token.get('transliteration', ''), code, token.get('strongs', []),
                    token.get('englishDisplay', token.get('english', '')),
                    token.get('englishStart'), token.get('englishEnd'), token.get('extendedStrongs', []),
                    token.get('suppliedWords', []),
                    None if token.get('stepAlignment') == 'exact-source-form-and-strong' else token.get('stepAlignment'),
                    language, token.get('footnote'),
                ])
                count += 1
            verses.append({'verse': verse['verse'], 'tokens': rows})
        output = ROOT / 'data/packs/language' / file.relative_to(source_root / 'normalized/alignments')
        write_json(output, {'format': 1, 'book': data['book'], 'chapter': data['chapter'], 'verses': verses})
        files.append(output)
    assert len(files) == 1189, len(files)
    assert count == 443626, count
    path = ROOT / 'data/packs/language/morphology.json'
    write_json(path, morphology)
    files.append(path)
    source = next(s for s in sources if s['id'] == 'bsb-tables').copy()
    source.update(license='Public Domain', notes='Publisher original-language words and English alignments are public domain. Added STEP annotations in the same collection retain their separate CC BY 4.0 license.')
    register_source(source, files)
    step = next(s for s in sources if s['id'] == 'step-tagnt-gospels').copy()
    step.update(id='step-original-language', title='STEP Bible original-language annotations', notes='Exact source-form and base-number joins only. Ambiguous or absent extended lexical IDs remain explicit gaps; Hebrew and Greek sources are pinned in data/provenance/scripture.json.')
    register_source(step, files)
    write_json(ROOT / 'data/provenance/scripture.json', {'sources': sources})
    for name in ['alignment-validation.json', 'step-token-summary.json']:
        copy_file(source_root / 'normalized' / name, ROOT / 'data/reports' / name)
    for name in ['normalize-language.py', 'import-sources.py', 'validate-pack.py']:
        copy_file(source_root / name, ROOT / 'scripts/importers' / name)
    pin_downloads(sources)
    print(f'Imported {count:,} authentic source tokens in {len(files)-1:,} compact chapter files')


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('source_pack')
    run(parser.parse_args().source_pack)
