from pathlib import Path
import csv, json, re, collections, zipfile, xml.etree.ElementTree as ET

ROOT = Path(__file__).resolve().parent
RAW = ROOT / 'raw'
OUT = ROOT / 'normalized'
def configure(root):
 global ROOT, RAW, OUT
 ROOT=Path(root).resolve();RAW=ROOT/'raw';OUT=ROOT/'normalized'
BOOKS = [
 ('GEN','Genesis','genesis'),('EXO','Exodus','exodus'),('LEV','Leviticus','leviticus'),('NUM','Numbers','numbers'),('DEU','Deuteronomy','deuteronomy'),
 ('JOS','Joshua','joshua'),('JDG','Judges','judges'),('RUT','Ruth','ruth'),('1SA','1 Samuel','1-samuel'),('2SA','2 Samuel','2-samuel'),
 ('1KI','1 Kings','1-kings'),('2KI','2 Kings','2-kings'),('1CH','1 Chronicles','1-chronicles'),('2CH','2 Chronicles','2-chronicles'),
 ('EZR','Ezra','ezra'),('NEH','Nehemiah','nehemiah'),('EST','Esther','esther'),('JOB','Job','job'),('PSA','Psalms','psalms'),
 ('PRO','Proverbs','proverbs'),('ECC','Ecclesiastes','ecclesiastes'),('SNG','Song of Songs','song-of-songs'),('ISA','Isaiah','isaiah'),
 ('JER','Jeremiah','jeremiah'),('LAM','Lamentations','lamentations'),('EZK','Ezekiel','ezekiel'),('DAN','Daniel','daniel'),
 ('HOS','Hosea','hosea'),('JOL','Joel','joel'),('AMO','Amos','amos'),('OBA','Obadiah','obadiah'),('JON','Jonah','jonah'),('MIC','Micah','micah'),
 ('NAM','Nahum','nahum'),('HAB','Habakkuk','habakkuk'),('ZEP','Zephaniah','zephaniah'),('HAG','Haggai','haggai'),('ZEC','Zechariah','zechariah'),('MAL','Malachi','malachi'),
 ('MAT','Matthew','matthew'),('MRK','Mark','mark'),('LUK','Luke','luke'),('JHN','John','john'),('ACT','Acts','acts'),('ROM','Romans','romans'),
 ('1CO','1 Corinthians','1-corinthians'),('2CO','2 Corinthians','2-corinthians'),('GAL','Galatians','galatians'),('EPH','Ephesians','ephesians'),('PHP','Philippians','philippians'),
 ('COL','Colossians','colossians'),('1TH','1 Thessalonians','1-thessalonians'),('2TH','2 Thessalonians','2-thessalonians'),('1TI','1 Timothy','1-timothy'),('2TI','2 Timothy','2-timothy'),
 ('TIT','Titus','titus'),('PHM','Philemon','philemon'),('HEB','Hebrews','hebrews'),('JAS','James','james'),('1PE','1 Peter','1-peter'),('2PE','2 Peter','2-peter'),
 ('1JN','1 John','1-john'),('2JN','2 John','2-john'),('3JN','3 John','3-john'),('JUD','Jude','jude'),('REV','Revelation','revelation'),
]
BY_CODE={code:(name,slug) for code,name,slug in BOOKS}
BY_NAME={name:slug for _,name,slug in BOOKS}
BY_NAME.update({'Psalm':'psalms','Song of Solomon':'song-of-songs'})
BOOK_ORDER={slug:i for i,(_,_,slug) in enumerate(BOOKS)}

def write_json(path,value):
 path.parent.mkdir(parents=True,exist_ok=True)
 path.write_text(json.dumps(value,ensure_ascii=False,separators=(',',':'))+'\n')

def normalize_space(text):
 return re.sub(r'\s+',' ',text).strip()

def bsb_text():
 rows=[]
 for line in (RAW/'bsb.txt').read_text(encoding='utf-8-sig').splitlines():
  match=re.match(r'^(.+) (\d+):(\d+)\t(.*)$',line)
  if not match:continue
  name,ch,v,text=match.groups()
  rows.append({'book':BY_NAME[name],'chapter':int(ch),'verse':int(v),'text':text.strip()})
 return rows

def usfx_text(name):
 z=zipfile.ZipFile(RAW/f'{name}_usfx.zip')
 doc=ET.fromstring(z.read(f'{name}_usfx.xml'))
 rows=[]; extras=[]
 skip={'id','ide','h','toc','s','d','cl','cp','rem'}
 for book in doc.findall('book'):
  code=book.get('id')
  if code not in BY_CODE:continue
  slug=BY_CODE[code][1];chapter=0;verse=None;buffer=[];notes=[];red=False
  def flush():
   nonlocal verse,buffer,notes,red
   if verse is not None:
    text=normalize_space(''.join(buffer))
    row={'book':slug,'chapter':chapter,'verse':int(verse.split('-')[0]),'text':text}
    if '-' in verse:row['verseEnd']=int(verse.split('-')[1])
    if notes:row['footnotes']=notes
    if red:row['containsWordsOfJesus']=True
    rows.append(row)
   verse=None;buffer=[];notes=[];red=False
  def walk(node):
   nonlocal chapter,verse,buffer,notes,red
   tag=node.tag
   if tag in skip:return
   if tag=='p' and node.get('sfm') in {'mt','ms','sp','imt','is','ip','iot','io','im','ili','ipq','ipr','iq'}:return
   if tag=='c':
    flush();chapter=int(node.get('id'));return
   if tag=='v':
    flush();verse=node.get('id');return
   if tag=='ve':flush();return
   if tag in {'f','x'}:
    if verse is not None:notes.append(normalize_space(''.join(node.itertext())))
    return
   if tag=='wj' and verse is not None:red=True
   if tag in {'p','q','b'} and verse is not None:buffer.append('\n')
   if verse is not None and node.text:buffer.append(node.text)
   for child in node:
    walk(child)
    if verse is not None and child.tail:buffer.append(child.tail)
  walk(book);flush()
 return rows

def export_translation(id,rows):
 rows.sort(key=lambda row:(BOOK_ORDER[row['book']],row['chapter'],row['verse']))
 assert len({(r['book'],r['chapter'],r['verse']) for r in rows})==len(rows)
 by_chapter=collections.defaultdict(list)
 for row in rows:by_chapter[(row['book'],row['chapter'])].append({k:v for k,v in row.items() if k not in {'book','chapter'}})
 for (book,ch),verses in by_chapter.items():write_json(OUT/'chapters'/id.lower()/book/f'{ch}.json',{'translation':id,'book':book,'chapter':ch,'verses':verses})
 write_json(OUT/'translations'/f'{id.lower()}.json',rows)
 return {'id':id,'verses':len(rows),'chapters':len(by_chapter),'books':len(set(r['book'] for r in rows)),'blankVerses':[f"{r['book']} {r['chapter']}:{r['verse']}" for r in rows if not r['text']]}

def main():
 reports=[]
 translations={'BSB':bsb_text(),'KJV':usfx_text('eng-kjv'),'WEB':usfx_text('engwebp')}
 web_source=translations['WEB']
 write_json(OUT/'translations'/'web-source.json',web_source)
 moved={24:25,25:26,26:27}
 normalized_web=[]
 for original in web_source:
  row=dict(original)
  if row['book']=='romans' and row['chapter']==16 and row['verse']==25:
   assert not row['text'], 'Expected an empty source placeholder before mapping the doxology'
   continue
  if row['book']=='romans' and row['chapter']==14 and row['verse'] in moved:
   row['sourceReference']=f"Romans 14:{row['verse']}"
   row['chapter']=16
   row['verse']=moved[row['verse']]
  normalized_web.append(row)
 translations['WEB']=normalized_web
 for id,rows in translations.items():
  report=export_translation(id,rows);reports.append(report);print(report)
 grid={(r['book'],r['chapter'],r['verse']) for r in translations['KJV']}
 differences={id:{'missingFromKJVGrid':sorted(f'{b} {c}:{v}' for b,c,v in grid-{(r['book'],r['chapter'],r['verse']) for r in rows}), 'extraBeyondKJVGrid':sorted(f'{r[0]} {r[1]}:{r[2]}' for r in {(r['book'],r['chapter'],r['verse']) for r in rows}-grid)} for id,rows in translations.items()}
 write_json(OUT/'translation-validation.json',{'translations':reports,'versification':differences,'mappingNotes':['WEB source Romans 14:24–26 is mapped to Romans 16:25–27 on the KJV verse grid. The source empty Romans 16:25 placeholder is replaced by the mapped verse. Original WEB source references are retained; no verse wording is changed. Unmapped rows remain in translations/web-source.json.']})
 bsb=translations['BSB'];chapter_counts=collections.Counter()
 for r in bsb:chapter_counts[r['book']]=max(chapter_counts[r['book']],r['chapter'])
 write_json(OUT/'books.json',[{'code':code,'name':name,'slug':slug,'order':i+1,'testament':'OT' if i<39 else 'NT','chapters':chapter_counts[slug]} for i,(code,name,slug) in enumerate(BOOKS)])
 for ref in [('genesis',1,1),('psalms',23,1),('john',1,1),('john',3,16),('revelation',22,21)]:
  print(ref,{id:next(r['text'] for r in rows if (r['book'],r['chapter'],r['verse'])==ref) for id,rows in translations.items()})
 print('Versification differences',differences)
if __name__=='__main__':
 import argparse
 parser=argparse.ArgumentParser();parser.add_argument('--root',type=Path,default=ROOT)
 configure(parser.parse_args().root);main()
