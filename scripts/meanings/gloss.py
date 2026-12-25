import json,re,gzip,difflib,collections,unicodedata
W=collections.defaultdict(list)
for i in range(1,605):
  for k,v in json.load(open(DATA+f'/pages/{i:03}.words.json')).items():
    s,a,w=map(int,k.split(':')); W[(s,a)].append((w,v))
for k in W: W[k].sort(key=lambda x:x[0])
def bare(s):
  s=unicodedata.normalize('NFKD',s).replace('\u0670','ا')
  s=re.sub(r'[^\u0621-\u064a\u0671 ]','',s)
  s=re.sub('[أإآٱٲ]','ا',s).replace('ى','ي').replace('ة','ه').replace('ـ','')
  return re.sub(r'\s+',' ',s).strip()
def skel(s): # consonants only, for spelling differences
  return re.sub('[اويءئؤ]','',bare(s))
def forms(v): return {bare(v['rasm_imlai']),bare(v['search']),bare(v['rasm_uthmani']),bare(v['qpc']),bare(v['rasm'])}
AFF=['','و','ف','ال','وال','فال','ب','ل','بال','لل','ك','كال','ا','س','ول','فل','وب','فب']
d=json.load(gzip.open(DATA+'/meanings.json.gz'))
out={};how=collections.Counter();miss=[];weak=[]
def score(g,v):
  fs=forms(v)
  if g in fs: return 3
  for f in fs:
    for p in AFF[1:]:
      if f==p+g or g==p+f: return 2.6
  if skel(g) and len(skel(g))>1 and any(skel(f)==skel(g) for f in fs): return 2.3
  r=max(difflib.SequenceMatcher(None,g,f).ratio() for f in fs)
  return r*2.2 if r>=.72 else 0
for a in d['data']:
  k=(a['surah'],a['ayah']);ws=W[k];used=[]
  for m in a['meanings']:
    if m['book_info']['id']!=491: continue
    pos=0
    for g in m['words']:
      toks=bare(g['text']).split()
      best=(0,0,0)
      for i in range(len(ws)):
        for n in {len(toks),len(toks)-1,len(toks)+1}:
          if n<1 or i+n>len(ws): continue
          if n==len(toks): sc=[score(t,w[1]) for t,w in zip(toks,ws[i:i+n])]; t=min(sc) and sum(sc)/n
          else:
            j=''.join(toks); t=max((score(j,{q:''.join(w[1][q] for w in ws[i:i+n]) for q in ('rasm_imlai','search','rasm_uthmani','qpc','rasm')})),0)*.98
          t2=t+(.05 if i>=pos else 0)
          if t and t2>best[0]+1e-9: best=(t2,i,n)
      if best[0]:
        s,i,n=best; pos=i
        how['exact' if s>=2.9 else 'prefix' if s>=2.5 else 'spelling' if s>=2.25 else 'close']+=1
        if s<2.25: weak.append((k,g['text'],' '.join(w[1]['rasm_imlai'] for w in ws[i:i+n]),round(s,2)))
        out.setdefault(f'{k[0]}:{k[1]}',[]).append([ws[i][0],ws[i+n-1][0],g['text'],g['meaning']])
      else: miss.append((k,g['text'],g['meaning'],' '.join(w[1]['rasm_imlai'] for w in ws)[:150]))
print(how,'missed',len(miss),'ayat',len(out))
print('covered words',sum(len({x for g in v for x in range(g[0],g[1]+1)}) for v in out.values()))
json.dump(dict(out=out,miss=miss,weak=weak),open(DATA+'/gloss.json','w'),ensure_ascii=False)
for m in miss[:45]: print(m)
print('---');
for m in weak[:70]: print(m)
