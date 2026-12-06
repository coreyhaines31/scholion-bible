from pathlib import Path
import csv, json, re, collections, unicodedata, html
from importlib.util import spec_from_file_location, module_from_spec

ROOT=Path(__file__).resolve().parent
spec=spec_from_file_location('translations',ROOT/'normalize-translations.py')
mod=module_from_spec(spec);spec.loader.exec_module(mod)
RAW=ROOT/'raw';OUT=ROOT/'normalized'
def configure(root):
 global ROOT, RAW, OUT
 ROOT=Path(root).resolve();RAW=ROOT/'raw';OUT=ROOT/'normalized';mod.configure(ROOT)
BOOK_CODES={code.lower():slug for code,_,slug in mod.BOOKS}
BOOK_CODES.update({'jhn':'john','sng':'song-of-songs'})

def strong_id(value):
 match=re.fullmatch(r'([GH])(\d+)([A-Za-z]*)',value)
 return f'{match[1]}{int(match[2])}{match[3]}' if match else value

def base_id(value):
 match=re.match(r'([GH])(\d+)',value)
 return f'{match[1]}{int(match[2])}' if match else value

def ids(value):
 return list(dict.fromkeys(strong_id(v) for v in re.findall(r'[GH]\d+[A-Za-z]*',value)))

def plain(value):
 value=re.sub(r'<br\s*/?>','\n',value,flags=re.I)
 value=re.sub(r'<p\b[^>]*>','\n',value,flags=re.I)
 value=html.unescape(re.sub(r'<[^>]*>','',value))
 return '\n'.join(re.sub(r'\s+',' ',x).strip() for x in value.splitlines()).strip()

def surface(value):
 return ''.join(c.casefold() for c in unicodedata.normalize('NFD',value) if unicodedata.category(c).startswith('L'))

def lexicons():
 entries=[]
 for path in sorted(RAW.glob('step-TBES*.txt')):
  source='step-tbesh' if 'TBESH' in path.name else 'step-tbesg'
  for line in path.read_text(encoding='utf-8-sig').splitlines():
   if not re.match(r'^[GH]\d+[A-Za-z]*\t',line):continue
   cols=line.split('\t')
   if len(cols)<8:raise ValueError((path.name,line[:60],len(cols)))
   extended=ids(cols[1])
   if not extended:raise ValueError(('No ID',cols[:2]))
   entry={'id':extended[0],'strong':base_id(cols[0]),'eStrong':strong_id(cols[0]),'sourceId':source,'lemma':cols[3].strip(),'transliteration':cols[4].strip(),'partOfSpeech':cols[5].strip(),'gloss':plain(cols[6]),'definition':plain(cols[7]),'unifiedIds':ids(cols[2]),'relationship':cols[1].strip()}
   entries.append(entry)
 by_id={e['id']:e for e in entries}
 assert len(by_id)==len(entries), 'Duplicate extended lexicon IDs'
 by_strong=collections.defaultdict(list)
 for entry in entries:by_strong[entry['strong']].append(entry)
 mod.write_json(OUT/'lexicon.json',entries)
 mod.write_json(OUT/'lexicon-index.json',[{k:e[k] for k in ['id','strong','lemma','transliteration','gloss','partOfSpeech','sourceId']} for e in entries])
 for key,values in by_strong.items():mod.write_json(OUT/'lexicon'/f'{key}.json',values)
 return by_id,by_strong

def step_tokens(by_id):
 tokens=[];unparsed=[];unknown_books=collections.Counter()
 for path in sorted(RAW.glob('step-TA[HG]*.txt')):
  hebrew='TAHOT' in path.name
  source='step-tahot' if hebrew else 'step-tagnt'
  for line in path.read_text(encoding='utf-8-sig').splitlines():
   match=re.match(r'^([1-3]?[A-Za-z]+)\.(\d+)\.(\d+)[^#\t]*#(\d+)([^\t]*)\t',line)
   if not match:continue
   code,ch,v,position,texttype=match.groups()
   slug=BOOK_CODES.get(code.lower())
   if not slug:unknown_books[code]+=1;continue
   cols=line.split('\t')
   if hebrew:
    if len(cols)<6:raise ValueError((path.name,line[:60]))
    original=cols[1];transliteration=cols[2];english=cols[3];extended=ids(cols[4]);morphology=cols[5]
    root_ids=ids(' '.join(re.findall(r'\{([^}]+)\}',cols[4]))) or extended
    lemma_candidates=list(dict.fromkeys(by_id[k]['lemma'] for k in root_ids if k in by_id))
    lemma=lemma_candidates[0] if len(lemma_candidates)==1 else None
   else:
    if len(cols)<5:raise ValueError((path.name,line[:60]))
    om=re.fullmatch(r'(.*?) \((.*?)\)',cols[1]);original=om[1] if om else cols[1];transliteration=om[2] if om else ''
    english=cols[2];extended=ids(cols[3].split('=')[0]);root_ids=extended;morphology=cols[3].split('=',1)[1] if '=' in cols[3] else ''
    lemma=cols[4].split('=',1)[0]
   ref=f'{slug}.{ch}.{v}'
   record={'id':f'{ref}.step-{position}{texttype}','book':slug,'chapter':int(ch),'verse':int(v),'position':int(position),'textType':texttype.lstrip('='),'original':original,'transliteration':transliteration,'englishGloss':plain(english),'extendedStrongs':extended,'rootStrongs':root_ids,'morphology':morphology,'sourceId':source}
   if lemma:record['lemma']=lemma
   if not hebrew:record['editions']=cols[5].split('+') if len(cols)>5 else []
   tokens.append(record)
 mod.write_json(OUT/'step-token-summary.json',{'count':len(tokens),'unknownBooks':unknown_books})
 by_verse=collections.defaultdict(list)
 for token in tokens:by_verse[(token['book'],token['chapter'],token['verse'])].append(token)
 chapters=collections.defaultdict(list)
 for key,values in by_verse.items():chapters[key[:2]].append({'verse':key[2],'tokens':values})
 for (book,ch),values in chapters.items():mod.write_json(OUT/'step-tokens'/book/f'{ch}.json',{'book':book,'chapter':ch,'verses':sorted(values,key=lambda x:x['verse'])})
 print('STEP tokens',len(tokens),'unknown',unknown_books)
 return by_verse

def alignments(step,by_id,by_strong):
 bsb=mod.bsb_text();by_ref={(r['book'],r['chapter'],r['verse']):r for r in bsb}
 rows=collections.defaultdict(list);headings={};current=None;cursor=0;gaps=collections.Counter();examples=collections.defaultdict(list)
 with (RAW/'bsb_tables.tsv').open(encoding='utf-8-sig',newline='') as f:
  reader=csv.reader(f,delimiter='\t',quoting=csv.QUOTE_NONE);next(reader)
  for raw in reader:
   if len(raw)!=23:raise ValueError(('Bad BSB row',len(raw)))
   if raw[12]:
    match=re.fullmatch(r'(.+) (\d+):(\d+)',raw[12])
    if not match:raise ValueError(('Bad BSB reference',raw[12]))
    current=(mod.BY_NAME[match[1]],int(match[2]),int(match[3]));cursor=0
    if raw[13]:headings[current]=plain(raw[13])
   if raw[4]=='z' or not any(raw[i].strip() for i in [5,18,19,20,21]):continue
   if current is None:raise ValueError('Token before reference')
   source=raw[5].strip();english=plain(raw[18]);untranslated=english=='-'
   if untranslated:english=''
   ref='.'.join(map(str,current));language=raw[4].lower()
   strongs=[f'H{int(raw[10])}'] if raw[10] else [f'G{int(raw[11])}'] if raw[11] else []
   source_order=float(raw[1] if language=='greek' else raw[0])
   item={'id':f'{ref}.bsb-{raw[2]}','englishOrder':int(raw[2]),'sourceOrder':int(source_order) if source_order.is_integer() else source_order,'original':source,'transliteration':raw[7].strip(),'morphology':raw[8].strip(),'morphologyDescription':raw[9].strip(),'strongs':strongs,'english':english,'prefix':plain(raw[17]),'suffix':plain(raw[19]+raw[20]),'language':language,'sourceId':'bsb-tables'}
   if untranslated:item['untranslated']=True
   if raw[21]:item['footnote']=plain(raw[21])
   display_english=english.replace('[','').replace(']','')
   if re.fullmatch(r'[.\s]+',display_english):display_english=''
   if display_english!=english:item['englishDisplay']=display_english
   supplied_words=re.findall(r'\[([^\]]+)\]',english)
   if supplied_words:item['suppliedWords']=supplied_words
   if display_english:
    text=by_ref[current]['text']
    pattern=(r'(?<!\w)' if display_english[0].isalnum() else '')+re.escape(display_english)+(r'(?!\w)' if display_english[-1].isalnum() else '')
    exact_match=re.compile(pattern,re.I).search(text,cursor)
    found=exact_match.start() if exact_match else -1
    if found>=0:item['englishStart']=found;item['englishEnd']=found+len(display_english);cursor=found+len(display_english);gaps['englishSegmentsMatched']+=1
    else:
     gaps['englishSegmentsUnmatched']+=1
     if len(examples['englishSegmentsUnmatched'])<30:examples['englishSegmentsUnmatched'].append({'reference':ref,'english':english,'text':text,'id':item['id']})
   if source and strongs:
    candidates=[t for t in step.get(current,[]) if surface(t['original'])==surface(source) and any(base_id(s) in strongs for s in t['rootStrongs'])]
    candidate_roots=list(dict.fromkeys(s for t in candidates for s in t['rootStrongs'] if base_id(s) in strongs))
    if len(candidate_roots)==1 and candidate_roots[0] in by_id:
     item['extendedStrongs']=candidate_roots;item['stepAlignment']='exact-source-form-and-strong'
     linked=by_id.get(candidate_roots[0])
     if linked:item['lemma']=linked['lemma']
     else:
      lemmas=list(dict.fromkeys(t['lemma'] for t in candidates if t.get('lemma')))
      if len(lemmas)==1:item['lemma']=lemmas[0]
     gaps['exactStepExtendedIdMatches']+=1
    elif len(candidate_roots)==1:
     item['stepRootStrongs']=candidate_roots;item['stepLexiconGap']=True
     gaps['stepSourceIdWithoutExactLexiconEntry']+=1
     for missing in candidate_roots:
      if missing not in examples['stepSourceIdsWithoutExactLexiconEntry']:examples['stepSourceIdsWithoutExactLexiconEntry'].append(missing)
     lemmas=list(dict.fromkeys(t['lemma'] for t in candidates if t.get('lemma')))
     if len(lemmas)==1:item['lemma']=lemmas[0]
    else:
     gaps['stepExtendedIdAmbiguousOrMissing']+=1
     if len(examples['stepExtendedIdAmbiguousOrMissing'])<30:examples['stepExtendedIdAmbiguousOrMissing'].append({'reference':ref,'original':source,'strongs':strongs,'candidateIds':candidate_roots})
    lexicon_ids=list(dict.fromkeys(e['id'] for s in strongs for e in by_strong.get(s,[])))
    item['lexiconIds']=lexicon_ids
    if not lexicon_ids:
     gaps['unresolvedBaseStrongs']+=1
     if len(examples['unresolvedBaseStrongs'])<30:examples['unresolvedBaseStrongs'].append({'reference':ref,'strongs':strongs})
   rows[current].append(item)
 chapters=collections.defaultdict(list)
 for verse in bsb:
  key=(verse['book'],verse['chapter'],verse['verse']);tokens=rows.get(key,[])
  value={'verse':verse['verse'],'tokens':tokens}
  if key in headings:value['heading']=headings[key]
  if not tokens:value['gap']='No aligned source token supplied for this verse position.';gaps['versePositionsWithoutTokens']+=1
  chapters[key[:2]].append(value)
 for (book,ch),values in chapters.items():mod.write_json(OUT/'alignments'/book/f'{ch}.json',{'book':book,'chapter':ch,'translation':'BSB','verses':values})
 postings=collections.defaultdict(set);occurrences=collections.Counter()
 for (book,ch,verse),tokens in rows.items():
  for token in tokens:
   for strong in token['strongs']:
    postings[strong].add(f'{book}.{ch}.{verse}');occurrences[strong]+=1
 mod.write_json(OUT/'strongs-postings.json',{key:sorted(refs) for key,refs in sorted(postings.items())})
 mod.write_json(OUT/'strongs-index.json',[{'strong':key,'occurrences':occurrences[key],'verseCount':len(refs),'entryIds':[e['id'] for e in by_strong[key]],'lemma':by_strong[key][0]['lemma'],'transliteration':by_strong[key][0]['transliteration'],'gloss':by_strong[key][0]['gloss']} for key,refs in sorted(postings.items())])
 gaps['usedNumericStrongIds']=len(postings)
 report={'counts':dict(gaps),'examples':dict(examples),'joinMethod':'BSB English alignment is publisher-supplied. An optional STEP extended lexical ID is attached only when the same verse has an exact Unicode letter-normalized source-form match and base Strong’s match, with one unambiguous extended root ID. All possible STEP lexicon IDs for a base number remain available separately; none is guessed.'}
 mod.write_json(OUT/'alignment-validation.json',report)
 print('BSB alignment statistics',dict(gaps))

if __name__=='__main__':
 import argparse
 parser=argparse.ArgumentParser();parser.add_argument('--root',type=Path,default=ROOT)
 configure(parser.parse_args().root)
 by_id,by_strong=lexicons();print('Lexicon entries',len(by_id),'base Strong IDs',len(by_strong),flush=True)
 step=step_tokens(by_id);alignments(step,by_id,by_strong)
