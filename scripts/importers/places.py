import argparse
import json
from pathlib import Path
from common import ROOT, copy_file, pin_downloads, register_source, write_json


def run(source_root):
    source_root = Path(source_root)
    manifest = json.loads((source_root / 'sources.json').read_text())
    records = manifest['files']
    books = json.loads((ROOT / 'data/packs/books.json').read_text())
    by_name = {book['name']: book['slug'] for book in books}
    by_name.update({'Psalm': 'psalms', 'Song of Solomon': 'song-of-songs'})
    chapter_index = {}
    for filename, source_id, license in [('places.json', 'openbible-places', 'CC-BY-4.0'), ('places-osm.json', 'openbible-places-osm', 'ODbL-1.0')]:
        data = json.loads((source_root / 'normalized' / filename).read_text())
        for place in data:
            for ref in place['references']:
                ref['bookSlug'] = by_name[ref['book']]
                key = f"{ref['bookSlug']}.{ref['chapter']}"
                chapter_index.setdefault(key, set()).add(place['id'])
        path = ROOT / 'data/packs/places' / filename
        write_json(path, data)
        source = next(row for row in records if row['file'] == 'normalized/' + filename).copy()
        source.update(id=source_id, title='OpenBible.info Bible geocoding' + (' · OSM-derived points' if license == 'ODbL-1.0' else ''), license=license)
        register_source(source, [path])
    index_path = ROOT / 'data/packs/places/by-chapter.json'
    write_json(index_path, {key: sorted(ids) for key, ids in chapter_index.items()})
    source = next(row for row in records if row['file'] == 'normalized/places.json').copy()
    source.update(id='openbible-place-references', title='OpenBible.info place-to-passage references')
    register_source(source, [index_path])
    maps = json.loads((source_root / 'normalized/maps.json').read_text())
    paths = []
    for map in maps:
        paths.append(copy_file(source_root / map['file'], ROOT / 'apps/web/public' / map['file']))
        map['license'] = 'Public Domain'
    path = ROOT / 'data/packs/maps.json'
    write_json(path, maps)
    paths.append(path)
    register_source({'id': 'natural-earth', 'title': 'Natural Earth basemaps', 'license': 'Public Domain', 'url': 'https://www.naturalearthdata.com/about/terms-of-use/', 'attribution': 'Made with Natural Earth. Modern geographic context; no reconstructed ancient borders.', 'fetchedAt': manifest['fetchedAt']}, paths)
    copy_file(source_root / 'normalized/places-report.json', ROOT / 'data/reports/places.json')
    write_json(ROOT / 'data/provenance/visual-sources.json', manifest)
    pin_downloads([row for row in records if row['file'].startswith('raw/') and row['file'].endswith(('.jsonl', '.geojson'))])
    print(f'Imported 1,342 place records and {len(maps)} basemaps; OSM-derived coordinates remain separately licensed')


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('source_pack')
    run(parser.parse_args().source_pack)
