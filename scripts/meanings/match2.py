exec(open(HERE+'/match.py').read())
V='\u064e\u064f\u0650\u0652'
def seg(s):
  s=unicodedata.normalize('NFC',s).replace('ـ',''); s=re.sub('^[وف](?=ال)','',s); s=s.lstrip(DIAC); s=re.sub('^ال(?=[^\u0651]?\u0651?)','',s) if re.match('^ال',s) and len(bare(s))>3 else s
  o=[]
  for ch in s:
    if '\u0621'<=ch<='\u064a' or ch=='\u0671': o.append([ch,''])
    elif o: o[-1][1]+=ch
  return o
DIAC='\u064b\u064c\u064d\u064e\u064f\u0650\u0651\u0652\u0670'
def vow(a,b):
  x,y=seg(a),seg(b)
  if len(x)!=len(y): return False
  for i,(p,q) in enumerate(zip(x[:-1],y[:-1])):
    u=[c for c in p[1] if c in V]; w=[c for c in q[1] if c in V]
    nx=x[i+1][0] if i+1<len(x) else ''
    if u and w and u[0]!=w[0]: return False
  return True
def choose(r,lem,pos,pat):
  ds=DF.get(r) or []; f=PF.get(pat)
  def noun():
    for g,t,d,p in ds:
      for x in re.split(r'\s+و?(?=ال)|\s+',t):
        if bare(re.sub('^و(?=ال)','',x)).removeprefix('ال') in (L(lem),L(lem).removeprefix('ال')) and vow(x,lem): return 'lem',x if len(t.split())>1 and False else t,d
    return None
  if not f: return noun()
  if pos in ('مصدر','اسم فاعل','اسم مفعول'):
    n0=noun()
    if n0: return n0
  for g,t,d,p in ds:
    if any(form_of(x,r)==f for x in g):
      if f=='I' and p>60: continue
      return 'form',t,d
  return None
CH={k:choose(*k) for k in KEY}
CUT=re.compile(r'\s*[،؛:]?\s*(?:و(?:ل)?ذلك|، و(?:قد|يستعمل|جمعه|الجمع|يسمّى|سمّي|سمّيت|يعبّر|يعتبر|أصله|روي|رجل|قوم|تارة|هو مقلوب|يضادّه|يضاده|منه|الواحد|قيل|أكثر ما|لهذا|بناء|بِنَاء|مصدر|فعله|قرئ|كلّ|حقيقة ذلك|على طريق|لتصوّر|إذا قيل|هو أن|عنه|به)|، (?:يقال|كقولهم|نحو|ثم|ثمّ|فتارة|كذا|كقول|فلذلك|بدلالة|أي: كثر|لقولهم|من قولهم|الواحد)).*$')
def short(d):
  e=CUT.sub('',d).strip(' ،؛:')
  for x in (' ولا',' وفيه',' حتى',' كما',' إلا',' في',' وأصله أن',' وأصله',' أو',' و',' نحو أن',' عمّا يصحّ أن',' الذي',' وأكثرُ ما',' وأكثر ما'):
    while e.endswith(x): e=e[:-len(x)].strip(' ،')
  if len(e)>130 and '،' in e[40:130]: e=e[:e.rindex('،',40,130)]
  return e
