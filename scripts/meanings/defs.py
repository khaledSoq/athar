exec(open(HERE+'/base.py').read())
P=json.load(open(HERE+'/P.json'))
for r in ('مول','نسو','مأي','خور','جيد','كلو','قول','وني','رمن'): P[r]=None
DIA='\u064b-\u0652\u0670'
def clean(k,t):
  # the headword is glued to the text: drop it
  hb=re.sub('['+DIA+']','',k); i=0;j=0
  while i<len(t) and j<len(hb):
    if t[i] in hb[j]: j+=1
    elif not re.match('['+DIA+']',t[i]): break
    i+=1
  t=t[i:] if j==len(hb) else t
  t=re.sub('^['+DIA+']+','',t).lstrip(' ّ')
  t=re.sub(r'([:.،؟\]])(?=[^\s\d.،:\])])',r'\1 ',t); t=re.sub(r'(?<=[\u0621-\u0652])\[',' [',t); t=re.sub(r'\s+([،.])',r'\1',t)
  return re.sub(r'\s+',' ',t).strip()
E={k:clean(k,t) for k,t in RG.items()}
STOP=re.compile(r'\s*(?:،|؛)?\s*(?:و|ف)?(?:قال تعالى|قال الله|قال عز|قال عزّ|قال:|قال الشاعر|يقال:|يقال |ومنه:|ومنه |قال صلّى|قال عليه|قال النبي|نحو:|كقوله|كقولهم|لقوله|وقوله|قوله تعالى|وقد يقال|وعلى ذلك قوله|وعلى هذا قوله|وقيل:|قال النّبيّ|وجمعه|جمعه:|ويقال).*$')
def cons(s): return re.sub('[اويءئؤأإآىه]','',re.sub('['+DIA+']','',s))
def inorder(a,b):
  it=iter(b); return all(c in it for c in a)
TERM=r'(?:ال)?[\u0621-\u0652\u0670]{2,}'
RX=re.compile(r'(?:(?<=^)|(?<=[.،:؛\]] ))(?:و|ف|ثم )?(?:أصل )?('+TERM+r'(?: و'+TERM+r'){0,3})(?: في الأصل| أصله| في اللغة)?\s*: ([^.]+)')
def defs(r,k):
  rc=cons(r); o=[]
  for m in RX.finditer(E[k]):
    ts=[re.sub('^و','',x) if i else x for i,x in enumerate(m.group(1).split())]
    good=[]
    for x in ts:
      b=bare(x); b2=b[2:] if b.startswith('ال') and len(b)>3 else b
      sk=b2 if len(rc)<2 else re.sub('[اوي]','',b2)
      if inorder(re.sub('[اويه]','',bare(r)),b2) and len(b2)<=len(r)+5: good.append(b2)
    if len(good)!=len(ts): continue
    d=STOP.sub('',m.group(2)).strip(' ،؛:'); 
    if len(d)<5 or len(d)>260 or '[' in d or d.count('(')!=d.count(')'): 
      if '[' in d:
        d=re.sub(r'\s*[،؛][^،؛]*\[.*$','',d).strip()
        if '[' in d or len(d)<5: continue
      else: continue
    o.append((good,m.group(1),d,m.start()))
  return o
DF={r:defs(r,k) for r,k in P.items() if k}
