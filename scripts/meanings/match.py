exec(open(HERE+'/defs.py').read())
def nw(s): return re.sub('[اويه]','',s)
def form_of(term,r):
  b=term; R0=bare(r).replace('ء','ا'); c=nw(b)
  rc=nw(R0)
  if b.startswith('است') and not R0.startswith('ست'): return 'X'
  if R0[0]!='ت' and b.startswith('ت'):
    if len(b)>3 and b[2:3]=='ا': return 'VI'
    if len(b)>=5 and b[-2]=='ي' or (b.endswith('ه') and len(b)>=5): return 'II'
    return 'V'
  if R0[0] not in 'ا' and b.startswith('ا') and len(b)>=4:
    if b[2:3]=='ت' and R0[1:2]!='ت': return 'VIII'
    if b[1]=='ن' and R0[0]!='ن': return 'VII'
    if 'ا' in b[2:]: return 'IV'
    return None
  if b.startswith('م') and R0[0]!='م': return 'III' if b.endswith('ه') and b[2:3]=='ا' else None
  if c==rc and len(b)<=len(R0)+2: return 'I'
  return None
PF={'فَعَلَ':'I','أَفْعَلَ':'IV','فَعَّلَ':'II','فاعَلَ':'III','تَفَعَّلَ':'V','تَفاعَلَ':'VI','انْفَعَلَ':'VII','افْتَعَلَ':'VIII','اسْتَفْعَلَ':'X'}
PT={}
for a in M:
  for w in a['morphology']['words']:
    for s in w['segments']:
      if s['role']=='stem': PT[(a['surah'],a['ayah'],w['number'])]=s['pattern']
def L(x): return bare(x or '')
def choose(r,lem,pos,pat):
  ds=DF.get(r) or []
  l=L(lem); f=PF.get(pat)
  if not f:   # a noun: the term itself
    for g,t,d,p in ds:
      if l in g: return 'lem',t,d
    for g,t,d,p in ds:
      if any(x.rstrip('ه')==l.rstrip('ه') and len(l)>2 for x in g): return 'fem',t,d
    return None
  if pos in ('مصدر','اسم فاعل','اسم مفعول'):
    for g,t,d,p in ds:
      if l in g: return 'lem',t,d
  for g,t,d,p in ds:
    if any(form_of(x,r)==f for x in g):
      if f=='I' and p>60: continue
      return 'form',t,d
  return None
KEY=collections.Counter(); OF={}
for k,v in MW.items():
  if v['root']: KEY[(v['root'],v['lem'],v['pos'] if v['pos'] in ('مصدر','اسم فاعل','اسم مفعول') else 'ف' if 'فعل' in v['pos'] else 'اسم',PT[k])]+=1
CH={k:choose(*k) for k in KEY}
