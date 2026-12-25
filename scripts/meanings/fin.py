exec(open(HERE+'/match2.py').read()); exec(open(HERE+'/rej.py').read()); exec(open(HERE+'/hand.py').read())
L1=[tuple(k) for k in json.load(open(HERE+'/L1.json'))]
def nb(s): return re.sub(r'[^\u0621-\u064a]','',re.sub('[أإآؤئءٱ]','ا',s.replace('ى','ي').replace('ة','ه')))
def find(k,a,b):
  t=E[k]; idx=[i for i,ch in enumerate(t) if '\u0621'<=ch<='\u064a']; s=''.join(nb(t[i]) for i in idx)
  p=s.find(nb(a))
  if p<0: return None
  q=p+len(nb(a))
  if b:
    z=s.find(nb(b),p)
    if z<0: return None
    q=z+len(nb(b))
  e=idx[q-1]+1
  while e<len(t) and t[e] in DIAC: e+=1
  return t[idx[p]:e]
R2={}   # (root, lemma, kind, pattern) -> text
for i,k in enumerate(L1):
  if i not in REJ:
    d=short(CH[k][2])
    if len(d)>=3: R2[k]=(CH[k][1],d)
bad=[]
VW={'a':'\u064e','i':'\u0650','u':'\u064f'}
for r,ls,a,b in HAND:
  t=find(P[r],a,b)
  if not t: bad.append((r,a)); continue
  for l in ls.split('|'):
    l,_,m=l.partition(':'); n0=0
    for k in KEY:
      if k[0]==r and (k[1]==l[1:] if l[0]=='=' else nb(k[1] or '')==nb(l)):
        if m=='ف' and k[2]!='ف': continue
        if m in VW:
          s=seg(k[1]); 
          if s and VW[m] not in s[0][1]: continue
        R2[k]=('',t.strip(' ،')); n0+=1
    if not n0: bad.append((r,l,'no lemma'))
if __name__=='__main__' and not globals().get('QUIET'):
  print('hand problems',bad); print('lemmas',len(R2),'words',sum(KEY[k] for k in R2))
  for r,ls,a,b in HAND: print(r,'|',find(P[r],a,b))
