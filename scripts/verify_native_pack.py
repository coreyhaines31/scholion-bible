from pathlib import Path
import argparse
import hashlib
import json
import sqlite3


def sha256(path):
    with path.open('rb') as source:
        return hashlib.file_digest(source, 'sha256').hexdigest()


parser = argparse.ArgumentParser(description='Read-only checks for a Scholion native SQLite collection.')
parser.add_argument('--database', type=Path, required=True)
parser.add_argument('--osm-database', type=Path)
parser.add_argument('--compare-database', type=Path)
args = parser.parse_args()
path = args.database.resolve()
osm_path = (args.osm_database or path.parent / 'places-odbl.sqlite').resolve()
db = sqlite3.connect(f'file:{path}?mode=ro', uri=True)
assert db.execute('PRAGMA integrity_check').fetchone()[0] == 'ok'
assert db.execute('PRAGMA foreign_key_check').fetchall() == []
assert db.execute('PRAGMA user_version').fetchone()[0] == 1
fixtures = []
for book, chapter, verse in [('genesis', 1, 1), ('psalms', 23, 1), ('john', 1, 1), ('john', 3, 16)]:
    rows = db.execute('SELECT translation_id,text FROM chapter_text WHERE book=? AND chapter=? AND verse=? ORDER BY translation_id', (book, chapter, verse)).fetchall()
    assert len(rows) == 3 and all(text for _, text in rows)
    fixtures.append({'book': book, 'chapter': chapter, 'verse': verse, 'translations': {name: text for name, text in rows}})
assert db.execute("SELECT COUNT(*) FROM chapter_text WHERE book='psalms' AND chapter=23").fetchone()[0] == 18
invalid = db.execute("SELECT COUNT(*) FROM tokens t JOIN verse_text v ON v.verse_id=t.verse_id AND v.translation_id='BSB' WHERE t.english_start IS NOT NULL AND (t.english_start<0 OR t.english_end<=t.english_start OR lower(substr(v.text,t.english_start+1,t.english_end-t.english_start))<>lower(t.english))").fetchone()[0]
assert invalid == 0
ranges = db.execute('SELECT COUNT(*) FROM tokens WHERE english_start IS NOT NULL').fetchone()[0]
fractional = db.execute('SELECT COUNT(*) FROM tokens WHERE source_order!=CAST(source_order AS INTEGER)').fetchone()[0]
assert ranges == 384543 and fractional == 40
assert db.execute("SELECT COUNT(*) FROM token_lexical_ids WHERE lexical_id='G3056' AND kind='numeric'").fetchone()[0] == 331
assert db.execute("SELECT COUNT(*) FROM lemma_postings WHERE normalized_lemma='λογοσ'").fetchone()[0] == 330
assert db.execute("SELECT COUNT(*) FROM tokens t JOIN token_lexical_ids i ON i.token_id=t.id WHERE t.book_id=1 AND t.chapter=1 AND t.verse=1 AND i.lexical_id='H7225G' AND i.kind='verified-extended'").fetchone()[0] == 1
assert db.execute('SELECT COUNT(*) FROM cross_references WHERE votes<0').fetchone()[0] == 1192
assert db.execute('SELECT COUNT(*) FROM commentary_sections WHERE book_id=19 AND chapter=23 AND start_verse<=1 AND end_verse>=1').fetchone()[0] == 1
companion_record = db.execute("SELECT sha256 FROM external_companions WHERE id='openbible-places-osm'").fetchone()[0]
assert sha256(osm_path) == companion_record
osm = sqlite3.connect(f'file:{osm_path}?mode=ro', uri=True)
assert osm.execute('PRAGMA integrity_check').fetchone()[0] == 'ok'
assert osm.execute('PRAGMA foreign_key_check').fetchall() == []
assert osm.execute('SELECT COUNT(*) FROM places').fetchone()[0] == 20
assert db.execute('SELECT COUNT(*) FROM places').fetchone()[0] == 1322
assert osm.execute('SELECT COUNT(*) FROM place_references').fetchone()[0] + db.execute('SELECT COUNT(*) FROM place_references').fetchone()[0] == 8742
query_plans = {}
for name, query, params in [
    ('reference', 'SELECT * FROM verse_keys WHERE book_id=? AND chapter=? AND verse=?', (43,1,1)),
    ('strong', 'SELECT token_id FROM token_lexical_ids WHERE lexical_id=? AND corpus=?', ('G3056','bsb')),
    ('lemma', 'SELECT token_id FROM lemma_postings WHERE normalized_lemma=?', ('λογοσ',)),
    ('commentary', 'SELECT id FROM commentary_sections WHERE book_id=? AND chapter=? AND start_verse<=? AND end_verse>=?', (43,3,16,16)),
    ('place', 'SELECT place_id FROM place_references WHERE book_id=? AND chapter=?', (43,3)),
]:
    query_plans[name] = [row[3] for row in db.execute('EXPLAIN QUERY PLAN '+query, params)]
    assert all('SEARCH' in detail for detail in query_plans[name]), (name, query_plans[name])
report = {'mainSha256': sha256(path), 'osmSha256': sha256(osm_path), 'englishRangesChecked': ranges, 'invalidEnglishRanges': invalid, 'fractionalSourceOrders': fractional, 'canonicalFixtures': fixtures, 'indexedQueryPlans': query_plans, 'integrity': 'ok', 'foreignKeys': 'ok', 'placeCollectionCount': 1342, 'placeReferenceCollectionCount': 8742}
if args.compare_database:
    other_path = args.compare_database.resolve()
    other = sqlite3.connect(f'file:{other_path}?mode=ro', uri=True)
    own_inputs = db.execute("SELECT value FROM metadata WHERE key='input_files'").fetchone()[0]
    other_inputs = other.execute("SELECT value FROM metadata WHERE key='input_files'").fetchone()[0]
    if own_inputs != other_inputs:
        raise ValueError('Input snapshots differ; this is not a deterministic-build comparison')
    assert sha256(path) == sha256(other_path), 'Database bytes differ for identical input snapshots'
    report['identicalRebuild'] = True
    other.close()
db.close(); osm.close()
path.with_suffix('.verification.json').write_text(json.dumps(report, ensure_ascii=False, indent=2)+'\n')
print(json.dumps({k:v for k,v in report.items() if k!='canonicalFixtures'}, ensure_ascii=False, indent=2))
