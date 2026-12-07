from collections import Counter


def word_counts(data):
    return Counter(word for book in data for rows in book['chapters'].values() for row in rows for word in row['text'].split())


def normalize(data, source, canon):
    before = word_counts(data)
    by_code = {b['code']: b for b in data}
    notes = []

    def merge(source_code, source_chapter, source_anchor, target_code, target_chapter, target_anchor, prefix=False):
        book = by_code.get(source_code)
        target_book = by_code.get(target_code)
        if not book or not target_book:
            return
        rows = book['chapters'].get(source_chapter, [])
        original = next((r for r in rows if r['anchor'] == source_anchor), None)
        target = next((r for r in target_book['chapters'].get(target_chapter, []) if r['anchor'] == target_anchor), None)
        if not original or not target:
            return
        parts = [original, target] if prefix else [target, original]
        target['text'] = ' '.join(r['text'] for r in parts if r['text'])
        target['footnotes'] = [n for r in parts for n in r.get('footnotes', [])]
        target['headings'] = [n for r in parts for n in r.get('headings', [])]
        if any(r.get('containsWordsOfJesus') for r in parts):
            target['containsWordsOfJesus'] = True
        target['sourceReference'] = f'{source_code} {source_chapter}:{source_anchor}; {target_code} {target_chapter}:{target_anchor}'
        rows.remove(original)
        notes.append(f'{source_code} {source_chapter}:{source_anchor} is included with {target_code} {target_chapter}:{target_anchor}; wording is preserved.')

    mapped = {'lsv', 'fbv', 'oeb', 'oeb-uk', 'nheb', 'nheb-je', 'nheb-me', 'web-uk', 'web-a', 'web-c', 'web-classic', 'web-uk-a', 'wmb', 'wmb-uk', 'f35', 'tcent'}
    if source['id'] in mapped:
        merge('3JN', 1, '15', '3JN', 1, '14')
        merge('REV', 12, '18', 'REV', 13, '1', prefix=True)
        romans = by_code.get('ROM', {}).get('chapters', {})
        old = romans.get(14, [])
        target = romans.get(16, [])
        moved = [next((r for r in old if r['anchor'] == str(v)), None) for v in [24, 25, 26]]
        placeholder = next((r for r in target if r['anchor'] == '25'), None)
        if all(moved) and placeholder is not None and not placeholder['text'] and not any(r['anchor'] in ['26', '27'] for r in target):
            target.remove(placeholder)
            for original, verse in zip(moved, [25, 26, 27]):
                old.remove(original)
                original['sourceReference'] = f'Romans 14:{original["anchor"]}'
                original['verse'], original['anchor'] = verse, str(verse)
                target.append(original)
            target.sort(key=lambda r: r['verse'])
            notes.append('Romans 14:24–26 is mapped to Romans 16:25–27; wording is preserved.')

    standard = {b['code']: b for b in canon}
    compatible = source['license'] != 'CC-BY-ND-4.0'
    for book in data:
        if book['code'] not in standard:
            continue
        counts = standard[book['code']]['verseCounts']
        for chapter, rows in book['chapters'].items():
            if chapter < 1 or chapter > len(counts):
                compatible = False
                continue
            for row in rows:
                if not row['anchor'].isdigit() or row.get('label') or not 1 <= row['verse'] <= counts[chapter - 1]:
                    compatible = False
    if compatible:
        for book in data:
            if book['code'] not in standard:
                continue
            for chapter, rows in book['chapters'].items():
                present = {row['verse'] for row in rows}
                for verse in range(1, standard[book['code']]['verseCounts'][chapter - 1] + 1):
                    if verse not in present:
                        rows.append({'verse': verse, 'anchor': str(verse), 'text': '', 'sourceOmitted': True})
                rows.sort(key=lambda r: r['verse'])
    assert word_counts(data) == before, f'Scripture wording changed: {source["id"]}'
    return 'kjv' if compatible else 'source', notes
