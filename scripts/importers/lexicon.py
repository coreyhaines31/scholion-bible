import argparse
import json
from pathlib import Path
from common import ROOT, register_source, write_json


def run(source_root):
    source_root = Path(source_root)
    normalized = source_root / 'normalized'
    books = json.loads((normalized / 'books.json').read_text())
    order = {book['slug']: book['order'] for book in books}
    def reference_key(value):
        book, chapter, verse = value.split('.')
        return order[book], int(chapter), int(verse)
    postings = json.loads((normalized / 'strongs-postings.json').read_text())
    index = json.loads((normalized / 'strongs-index.json').read_text())
    counts = {row['strong']: row for row in index}
    groups = {'G': {}, 'H': {}}
    all_entries = set()
    complete_index = []
    for file in sorted((normalized / 'lexicon').glob('*.json')):
        entries = json.loads(file.read_text())
        strong = file.stem
        all_entries.update(entry['id'] for entry in entries)
        refs = sorted(postings.get(strong, []), key=reference_key)
        occurrences = counts.get(strong, {}).get('occurrences', 0)
        groups[strong[0]][strong] = {'id': strong, 'entries': entries, 'references': refs, 'occurrences': occurrences, 'verseCount': len(refs)}
        first = entries[0]
        complete_index.append({'strong': strong, 'occurrences': occurrences, 'verseCount': len(refs), 'entryIds': [entry['id'] for entry in entries], 'lemma': first['lemma'], 'transliteration': first['transliteration'], 'gloss': first['gloss']})
    missing = set()
    for file in (ROOT / 'data/packs/language').glob('*/*.json'):
        data = json.loads(file.read_text())
        for verse in data['verses']:
            for token in verse['tokens']:
                missing.update(strong for strong in token[5] if strong not in groups[strong[0]])
                missing.update(entry for entry in token[9] if entry not in all_entries)
    assert not missing, sorted(missing)
    assert len(all_entries) == 22717, len(all_entries)
    sources = json.loads((source_root / 'sources-manifest.json').read_text())['sources']
    index_path = ROOT / 'data/packs/lexicon/index.json'
    write_json(index_path, sorted(complete_index, key=lambda row: (row['strong'][0], int(row['strong'][1:]))))
    for language, prefix, source_id in [('greek', 'G', 'step-tbesg'), ('hebrew', 'H', 'step-tbesh')]:
        path = ROOT / f'data/packs/lexicon/{language}.json'
        write_json(path, groups[prefix])
        chunks = {}
        for strong, value in groups[prefix].items():
            chunks.setdefault(int(strong[1:]) // 100, {})[strong] = value
        chunk_paths = []
        for number, values in sorted(chunks.items()):
            chunk_path = ROOT / f'data/packs/lexicon/chunks/{prefix.lower()}{number}.json'
            write_json(chunk_path, values)
            chunk_paths.append(chunk_path)
        source = next(source for source in sources if source['id'] == source_id).copy()
        source['notes'] += ' Numeric lexical IDs include documented STEP additions; occurrence counts describe the shipped Berean alignment corpus, not every possible manuscript tradition.'
        register_source(source, [path, index_path, *chunk_paths])
    print(f'Imported {len(all_entries):,} entries in {len(complete_index):,} lexical groups; every emitted token ID resolves')
    print('G3056:', groups['G']['G3056']['occurrences'], 'tokens in', groups['G']['G3056']['verseCount'], 'BSB verses')


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('source_pack')
    run(parser.parse_args().source_pack)
