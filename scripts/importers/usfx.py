import re
import xml.etree.ElementTree as ET


def plain(node):
    return ' '.join(''.join(node.itertext()).split())


def parse_usfx(raw, selected_codes):
    output = []
    ignored = {'id', 'ide', 'h', 'toc', 'rem', 'cl', 'cp', 'ca', 'va', 'figure', 'fig'}
    introductions = {'mt', 'ms', 'sp', 'imt', 'is', 'ip', 'iot', 'io', 'im', 'ili', 'ipq', 'ipr', 'iq', 'r'}
    for book in ET.fromstring(raw).findall('book'):
        code = book.get('id')
        if code not in selected_codes:
            continue
        title = next((plain(n) for n in book if n.tag == 'toc' and n.get('level') == '2' and plain(n)), code)
        chapters = {}
        chapter = None
        anchor = None
        buffer, notes, headings = [], [], []
        printed = None
        red = False

        def flush():
            nonlocal anchor, buffer, notes, printed, red, headings
            if anchor is None:
                return
            if anchor is not None:
                match = re.fullmatch(r'(\d+)([a-z]*)(?:-(\d+)([a-z]*))?', anchor)
                if not match:
                    raise ValueError(f'Unsupported source verse label: {code} {chapter}:{anchor}')
                row = {'verse': int(match[1]), 'anchor': anchor, 'text': ' '.join(''.join(buffer).split())}
                if printed and printed != anchor:
                    row['label'] = printed
                if match[3]:
                    row['verseEnd'] = int(match[3])
                if notes:
                    row['footnotes'] = notes
                if headings:
                    row['headings'] = headings
                if red:
                    row['containsWordsOfJesus'] = True
                rows = chapters.setdefault(chapter, [])
                previous = next((r for r in rows if r['anchor'] == anchor), None)
                if previous:
                    previous['text'] = ' '.join(filter(None, [previous['text'], row['text']]))
                    for field in ['footnotes', 'headings']:
                        if row.get(field):
                            previous.setdefault(field, []).extend(row[field])
                    previous['sourceSegments'] = previous.get('sourceSegments', 1) + 1
                    if row.get('containsWordsOfJesus'):
                        previous['containsWordsOfJesus'] = True
                else:
                    rows.append(row)
            anchor, buffer, notes, headings, printed, red = None, [], [], [], None, False

        def walk(node):
            nonlocal chapter, anchor, printed, red
            tag = node.tag
            if tag in ignored:
                return
            if tag == 'c':
                flush()
                headings.clear()
                chapter = int(node.get('id'))
                return
            if tag == 'v':
                flush()
                if chapter is None:
                    raise ValueError(f'Verse without a chapter: {code}')
                anchor = node.get('id')
                return
            if tag == 've':
                flush()
                return
            if tag in {'f', 'x'}:
                if anchor is not None:
                    notes.append(plain(node))
                return
            if tag == 'vp':
                printed = plain(node)
                return
            if tag in {'s', 'd'}:
                flush()
                headings.append(plain(node))
                return
            if tag == 'p' and node.get('sfm') in introductions:
                return
            if tag == 'wj' and anchor is not None:
                red = True
            if tag in {'p', 'q', 'b'} and anchor is not None:
                buffer.append('\n')
            if anchor is not None and node.text:
                buffer.append(node.text)
            for child in node:
                walk(child)
                if anchor is not None and child.tail:
                    buffer.append(child.tail)

        walk(book)
        flush()
        if chapters:
            output.append({'code': code, 'title': title, 'chapters': chapters})
    return output
