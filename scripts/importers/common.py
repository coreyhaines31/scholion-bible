from pathlib import Path
import hashlib
import json
import shutil

ROOT = Path(__file__).resolve().parents[2]


def write_json(path, value):
    path = Path(path)
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(value, ensure_ascii=False, sort_keys=True, separators=(',', ':')) + '\n', encoding='utf-8')


def register_source(source, paths):
    manifest_path = ROOT / 'data/sources.json'
    manifest = json.loads(manifest_path.read_text())
    entry = {
        'id': source['id'], 'title': source.get('title', source.get('name', source['id'])),
        'license': source['license'], 'url': source.get('sourceHome', source.get('sourceUrl', source.get('url'))),
        'licenseUrl': source.get('licenseUrl', ''), 'attribution': source['attribution'],
        'attributionUrl': source.get('attributionUrl', source.get('sourceHome', source.get('sourceUrl', source.get('url')))),
        'fetchedAt': source.get('fetchedAt', '2026-12-06'), 'notes': source.get('notes', ''),
        'files': [{'path': str(Path(path).relative_to(ROOT)), 'sha256': hashlib.sha256(Path(path).read_bytes()).hexdigest()} for path in sorted(set(map(Path, paths)))],
    }
    if source.get('sha256'):
        download_url = source.get('url') if source.get('rawFile') else source.get('sourceUrl', source.get('url'))
        entry['upstream'] = {'url': download_url, 'sha256': source['sha256']}
    for field in ['processing', 'sourceWordingSha256', 'wordingSha256']:
        if source.get(field):
            entry[field] = source[field]
    assert entry['files'], entry['id']
    manifest['sources'] = [s for s in manifest['sources'] if s['id'] != entry['id']] + [entry]
    manifest['sources'].sort(key=lambda s: s['id'])
    write_json(manifest_path, manifest)


def pin_downloads(sources):
    path = ROOT / 'data/sources.lock.json'
    current = {row['id']: row for row in json.loads(path.read_text())}
    for source in sources:
        raw = source.get('file', source.get('rawFile', ''))
        if not raw or not source.get('sha256'):
            continue
        current[source['id']] = {'id': source['id'], 'url': source.get('sourceUrl', source.get('url')), 'path': 'data/' + raw, 'sha256': source['sha256']}
    write_json(path, sorted(current.values(), key=lambda row: row['id']))


def copy_json_tree(source, target):
    paths = []
    for file in sorted(Path(source).rglob('*.json')):
        path = Path(target) / file.relative_to(source)
        write_json(path, json.loads(file.read_text()))
        paths.append(path)
    return paths


def copy_file(source, target):
    target = Path(target)
    target.parent.mkdir(parents=True, exist_ok=True)
    shutil.copy2(source, target)
    return target


def append_source_files(source_id, paths):
    path = ROOT / 'data/sources.json'
    manifest = json.loads(path.read_text())
    source = next(source for source in manifest['sources'] if source['id'] == source_id)
    current = {file['path']: file for file in source['files']}
    for file in paths:
        file = Path(file)
        relative = str(file.relative_to(ROOT))
        current[relative] = {'path': relative, 'sha256': hashlib.sha256(file.read_bytes()).hexdigest()}
    source['files'] = sorted(current.values(), key=lambda file: file['path'])
    write_json(path, manifest)
