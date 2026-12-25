exec(open(HERE+'/base.py').read())
d=json.load(gzip.open(DATA+'/meanings.json.gz')); G=collections.defaultdict(list); miss=collections.Counter(); weak=[]
def link(k,text,ws,pos):
  T=bare(text).split(); best=(0,0,0)
  for i in range(len(ws)):
    for m in {len(T),len(T)-1,len(T)+1}:
      if m<1 or i+m>len(ws): continue
      if m==len(T):
        sc=[score(t,w[1]) for t,w in zip(T,ws[i:i+m])]; t=min(sc) and sum(sc)/m
      else:
        t=max(score(''.join(T),{q:''.join(w[1][q] for w in ws[i:i+m]) for q in ('rasm_imlai','search','rasm_uthmani','qpc','rasm')}),0)*.98
      t2=t+(.05 if i>=pos else 0)
      if t and t2>best[0]+1e-9: best=(t2,i,m)
  return best
for a in d['data']:
  k=(a['surah'],a['ayah']); ws=W[k]
  for m in a['meanings']:
    b=m['book_info']['id']
    if b not in (208,327): continue
    pos=0
    for g in m['words']:
      if not bare(g['text']): miss[b]+=1; continue
      s,i,n_=link(k,g['text'],ws,pos)
      if s<2.25:
        weak.append((b,k,g['text'],' '.join(w[1]['rasm_imlai'] for w in ws[i:i+n_]),round(s,2),g['meaning'][:40])); miss[b]+=1; continue
      pos=i; G[k].append([b,ws[i][0],ws[i+n_-1][0],g['text'].strip(),re.sub(r'\s+',' ',g['meaning']).strip()])
