import json
import unicodedata
from common import ROOT, append_source_files, write_json


def normalize(value):
    return ''.join(char for char in unicodedata.normalize('NFD', value).casefold() if not unicodedata.combining(char)).replace('ς', 'σ')


def run():
    pack = ROOT / 'data/packs'
    books = json.loads((pack / 'books.json').read_text())
    entries = {}
    for language in ['greek', 'hebrew']:
        groups = json.loads((pack / f'lexicon/{language}.json').read_text())
        for group in groups.values():
            entries.update({entry['id']: entry for entry in group['entries']})
    annotations = {}
    for book in books:
        for chapter in range(1, book['chapters'] + 1):
            data = json.loads((pack / f'language/{book["slug"]}/{chapter}.json').read_text())
            for verse in data['verses']:
                strongs, lemmas = set(), set()
                for token in verse['tokens']:
                    strongs.update(token[5])
                    strongs.update(token[9])
                    for lexical_id in token[9]:
                        assert lexical_id in entries, lexical_id
                        lemmas.add(normalize(entries[lexical_id]['lemma']))
                annotations[(book['order'], chapter, verse['verse'])] = (sorted(strongs), sorted(lemmas))
    outputs = []
    for translation, source_id in [('bsb', 'bsb-text'), ('kjv', 'kjv-usfx'), ('web', 'web-usfx')]:
        rows = []
        for book in books:
            for chapter in range(1, book['chapters'] + 1):
                data = json.loads((pack / f'translations/{translation}/{book["slug"]}/{chapter}.json').read_text())
                for verse in data['verses']:
                    strongs, lemmas = annotations.get((book['order'], chapter, verse['verse']), ([], []))
                    row = {'book': book['order'], 'chapter': chapter, 'verse': verse['verse'], 'text': verse['text'], 'strongs': strongs, 'lemmas': lemmas}
                    if verse.get('sourceReference'):
                        row['sourceReference'] = verse['sourceReference']
                    rows.append(row)
        assert len(rows) == 31102
        path = pack / f'search/{translation}.json'
        write_json(path, rows)
        append_source_files(source_id, [path])
        outputs.append(path)
    append_source_files('step-original-language', outputs)
    print('Built three complete search corpora with canonical references and exact lexical annotations')


if __name__ == '__main__':
    run()
