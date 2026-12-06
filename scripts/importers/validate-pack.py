from pathlib import Path
import argparse,collections,hashlib,json,re,unicodedata

parser=argparse.ArgumentParser();parser.add_argument('--root',type=Path,default=Path(__file__).resolve().parent)
root=parser.parse_args().root.resolve();out=root/'normalized'
read=lambda p:json.loads(p.read_text())
books=read(out/'books.json');assert len(books)==66
translations={name:read(out/'translations'/f'{name.lower()}.json') for name in ['BSB','KJV','WEB']}
key=lambda row:(row['book'],row['chapter'],row['verse'])
grid={key(row) for row in translations['KJV']}
for name,rows in translations.items():
 assert len(rows)==31102 and {key(row) for row in rows}==grid,name
 assert len({(row['book'],row['chapter']) for row in rows})==1189,name
 assert len({row['book'] for row in rows})==66,name
 assert all(ord(char)<=65535 for row in rows for char in row['text']), 'Offsets require UTF-16 check for any non-BMP character'
bsb={key(row):row['text'] for row in translations['BSB']}
lexicon=read(out/'lexicon.json');ids={e['id'] for e in lexicon};bases={e['strong'] for e in lexicon}
assert len(ids)==len(lexicon)==22717
assert all(re.fullmatch('[GH][1-9][0-9]*',base) for base in bases)
lexical_groups={prefix:len({s for s in bases if s.startswith(prefix)}) for prefix in ['G','H']}
original_groups={prefix:len({s for s in bases if s.startswith(prefix) and int(s[1:])<=(5624 if prefix=='G' else 8674)}) for prefix in ['G','H']}
token_ids=set();counts=collections.Counter();unresolved_extended=collections.Counter()
for path in sorted((out/'alignments').glob('*/*.json')):
 chapter=read(path)
 for verse in chapter['verses']:
  text=bsb[(chapter['book'],chapter['chapter'],verse['verse'])]
  cursor=0
  for token in verse['tokens']:
   assert token['id'] not in token_ids;token_ids.add(token['id'])
   assert all(s in bases for s in token['strongs']),token['id']
   assert all(e in ids for e in token.get('lexiconIds',[])),token['id']
   for extended in token.get('extendedStrongs',[]):
    if extended not in ids:unresolved_extended[extended]+=1
   if 'englishStart' in token:
    start,end=token['englishStart'],token['englishEnd'];display=token.get('englishDisplay',token['english'])
    assert 0<=start<end<=len(text) and start>=cursor,token['id']
    assert text[start:end].lower()==display.lower(),(token['id'],text[start:end],display)
    cursor=end;counts['validEnglishRanges']+=1
   counts['tokens']+=1
 assert len(chapter['verses'])==len([r for r in translations['BSB'] if r['book']==chapter['book'] and r['chapter']==chapter['chapter']])
assert not unresolved_extended,unresolved_extended
john=read(out/'alignments'/'john'/'1.json');word=next(t for v in john['verses'] if v['verse']==1 for t in v['tokens'] if t['english']=='Word' and t['strongs']==['G3056'])
assert word['strongs']==['G3056'] and word['extendedStrongs']==['G3056']
assert unicodedata.normalize('NFD',word['lemma'])==unicodedata.normalize('NFD','λόγος')
genesis=read(out/'alignments'/'genesis'/'1.json');first=genesis['verses'][0]['tokens'][0]
assert first['strongs']==['H7225'] and first['extendedStrongs']==['H7225G']
assert bsb[('genesis',1,1)]=='In the beginning God created the heavens and the earth.'
assert bsb[('john',1,1)]=='In the beginning was the Word, and the Word was with God, and the Word was God.'
web=next(r for r in translations['WEB'] if key(r)==('romans',16,25));assert web['sourceReference']=='Romans 14:24' and web['text']
independent=read(out/'independent-text-validation.json');assert all(not report['textDifferenceCount'] and not report['extraUSFMReferences'] for report in independent.values())
summary={'translationVersePositions':{k:len(v) for k,v in translations.items()},'lexiconEntries':len(lexicon),'numericLexicalGroupsIncludingSTEPAdditions':lexical_groups,'originalStrongRangeGroups':original_groups,'alignment':dict(counts),'unresolvedExtendedIds':dict(unresolved_extended),'strongsWithBSBOccurrences':len(read(out/'strongs-index.json')),'sourceCommit':'5de0a47f35f0fc13dfe1430d104e5db8a4285f9c'}
(out/'pack-validation.json').write_text(json.dumps(summary,ensure_ascii=False,separators=(',',':'))+'\n')
print(json.dumps(summary,indent=2))
