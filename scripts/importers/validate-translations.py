from pathlib import Path
import importlib.util, json, re, zipfile, collections
import argparse
SCRIPT_ROOT=Path(__file__).resolve().parent
parser=argparse.ArgumentParser();parser.add_argument('--root',type=Path,default=SCRIPT_ROOT)
ROOT=parser.parse_args().root.resolve()
s=importlib.util.spec_from_file_location('translation_importer',SCRIPT_ROOT/'normalize-translations.py');m=importlib.util.module_from_spec(s);s.loader.exec_module(m);m.configure(ROOT)

def independent_usfm(name):
 z=zipfile.ZipFile(ROOT/'raw'/f'{name}_usfm.zip');rows={}
 for path in z.namelist():
  if not path.lower().endswith(('.usfm','.sfm')):continue
  value=z.read(path).decode('utf-8-sig')
  match=re.search(r'\\id\s+(\w+)',value)
  if not match or match[1] not in m.BY_CODE:continue
  book=m.BY_CODE[match[1]][1]
  value=re.sub(r'\\[fx]\s.*?\\[fx]\*','',value,flags=re.S)
  value=re.sub(r'^\\(?:s\d*|sp|ms\d*|mt\d*|mte\d*|r|d|cl|cp|toc\d*)\b[^\n]*','',value,flags=re.M)
  value=re.sub(r'\\\+?w\s+([^|]+)\|.*?\\\+?w\*',r'\1',value,flags=re.S)
  pieces=re.split(r'\\(c|v)\s+(\d+(?:-\d+)?)\s*',value)
  ch=0
  for i in range(1,len(pieces),3):
   tag,n,text=pieces[i:i+3]
   if tag=='c':ch=int(n);continue
   text=re.sub(r'\\\+?[A-Za-z][A-Za-z0-9-]*\*','',text)
   text=re.sub(r'\\\+?[A-Za-z][A-Za-z0-9-]*\s?','',text)
   text=m.normalize_space(text)
   key=(book,ch,int(n.split('-')[0]));rows[key]=text
 return rows

report={};failures=[]
for id,name in [('KJV','eng-kjv'),('WEB','engwebp')]:
 actual=m.usfx_text(name);expected=independent_usfm(name)
 differences=[]
 for row in actual:
  key=(row['book'],row['chapter'],row['verse'])
  if expected.get(key)!=row['text']:differences.append({'reference':'.'.join(map(str,key)),'usfx':row['text'],'usfm':expected.get(key)})
 extra=set(expected)-{(r['book'],r['chapter'],r['verse']) for r in actual}
 report[id]={'usfxVerses':len(actual),'usfmVerses':len(expected),'textDifferenceCount':len(differences),'examples':differences[:30],'extraUSFMReferences':['.'.join(map(str,k)) for k in sorted(extra)]}
 print(id,'USFX vs independently parsed USFM differences',len(differences),'extra USFM refs',len(extra))
 if differences or extra:failures.append(id)
m.write_json(ROOT/'normalized'/'independent-text-validation.json',report)
assert not failures, 'Source representation differences need inspection: '+','.join(failures)
