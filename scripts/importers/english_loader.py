import hashlib
import json
import re
from urllib.request import urlopen
import zipfile

from usfx import parse_usfx
from usfm import parse_usfm


def acquire(source, cache):
    name = source.get('rawName', source.get('upstreamId', '') + '_usfx.zip')
    path = cache / name
    if not path.exists():
        cache.mkdir(parents=True, exist_ok=True)
        with urlopen(source['downloadUrl'], timeout=90) as response:
            raw = response.read()
        if hashlib.sha256(raw).hexdigest() != source['sha256']:
            raise ValueError(f'Changed upstream bytes: {source["id"]}')
        path.write_bytes(raw)
    if hashlib.sha256(path.read_bytes()).hexdigest() != source['sha256']:
        raise ValueError(f'Checksum mismatch: {path}')
    return path


def text_notice(raw):
    from html import unescape
    text = re.sub(r'<(script|style)\b[^>]*>.*?</\1>', '', raw, flags=re.S | re.I)
    return ' '.join(unescape(re.sub(r'<[^>]*>', ' ', text)).split())


def load(source, path, canon, scratch):
    kind = source.get('format', 'usfx')
    if kind == 'sword':
        from sword_english import parse_sword
        data, metadata = parse_sword(path, source['module'], canon, scratch)
        return data, json.dumps(metadata, ensure_ascii=False, indent=2)
    if kind == 'berean':
        by_name = {b['name']: b['code'] for b in canon}
        by_name.update({'Psalm': 'PSA', 'Song of Solomon': 'SNG'})
        chapters = {}
        for line in path.read_text(encoding='utf-8-sig').splitlines():
            match = re.fullmatch(r'(.+?) (\d+):(\d+)\t(.*)', line)
            if match:
                name, chapter, verse, text = match.groups()
                code = by_name[name]
                chapters.setdefault(code, {}).setdefault(int(chapter), []).append({'verse': int(verse), 'anchor': verse, 'text': text})
        data = [{'code': code, 'title': code, 'chapters': rows} for code, rows in chapters.items()]
        assert sum(len(rows) for b in data for rows in b['chapters'].values()) == 31102
        return data, path.read_text(encoding='utf-8-sig').splitlines()[0] + '\nPublic domain dedication: https://berean.bible/terms.htm'
    with zipfile.ZipFile(path) as archive:
        if kind == 'usfm':
            data = []
            for name in sorted(archive.namelist()):
                if name.endswith('.usfm'):
                    data.extend(parse_usfm(archive.read(name).decode('utf-8-sig')))
            notice = archive.read(next(n for n in archive.namelist() if n.endswith('/LICENSE.md'))).decode('utf-8-sig')
            return data, notice
        raw = archive.read(next(n for n in archive.namelist() if n.endswith('_usfx.xml')))
        data = parse_usfx(raw, set(source['publishedBooks']))
        by_code = {b['code']: b for b in data}
        return [by_code[c] for c in source['publishedBooks'] if c in by_code], text_notice(archive.read('copr.htm').decode('utf-8-sig'))
