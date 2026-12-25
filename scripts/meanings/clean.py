exec(open(HERE+'/creed.py').read())
def tidy(t):
  t=re.split(r'\[?\(?\bزه\b\)?\]?',t)[0]
  t=re.split(r'[،.]?\s*(?:ومنه قول (?!ه)|قال الشاعر|قال الراجز|وأنشد|كقول الشاعر|قال ابن مالك)',t)[0]
  t=re.sub(r'\[|\]|«\d+»|\(\d+\)|\{\d+\}','',t); t=re.sub(r'\s+([،.:؛؟])',r'\1',t); t=re.sub(r'([.:،؛])(?=[^\s.\d»)])',r'\1 ',t)
  t=re.sub(r'\s+',' ',t).strip(' ،؛-')
  t=re.sub(r'^\d+','',t).replace('- عز وجل-','عز وجل').replace('- تعالى-','تعالى')
  return t
def cut(t,mx=150):
  if len(t)<=mx: return t
  best=0
  for m in re.finditer(r'\.(?= )|؛| (?=(?:وقيل|ويقال|وقال|وأصل|واشتقاق)\b)',t):
    if 8<=m.start()<=mx: best=m.start()
  if best: return t[:best].strip(' ،؛')
  c=[m.start() for m in re.finditer('،',t) if 30<=m.start()<=mx]
  return None
DROP=re.compile('زائد|(^| )صله|نسخ|منسوخ|السيف|قدرته|سلطانه|عقوبته|رضاه|ذاته|قهره|استول|المتشابه|جارحه|التجسيم|المعتزل|الاشعر|جوهر|يروي|عن النبي|قال النبي|الهاء|كنايه عن|راجع|مقدم|موخر|اضمار|محذوف|حذف|لغتان|غير منصرف|ممنوع|تقديره|الواو|الالف|الباء |اللام|نصب|رفع بال|فخر الدين|القاموس|الكشاف|سيبويه|حرف')
STARTBAD=re.compile('^(و?قيل|ثم|و?قوله|ايضا|كذلك|وكذا|مثل قوله|كقوله|فيه|هل|قال)( |$)')
G2=collections.defaultdict(list); cnt=collections.Counter()
for k,v in sorted(G.items()):
  for b,i,j,h,t in v:
    if any(hidden((k[0],k[1],x)) for x in range(i,j+1)): cnt['creed']+=1; continue
    t=cut(tidy(t))
    if not t: cnt['long']+=1; continue
    x=bare(t)
    if DROP.search(x) or STARTBAD.search(x): cnt['drop']+=1; continue
    if len(x)<2 or j-i>5: cnt['short']+=1; continue
    if re.search(r'( و| ثم| في| من| او| ان| الي| ليس| وهو| قال| قوله| وقيل)$',' '+x) : cnt['open']+=1; continue
    if t.count('«')!=t.count('»') or t.count('(')!=t.count(')'): cnt['paren']+=1; continue
    G2[k].append([b,i,j,h.strip(' .،:'),t.rstrip('.،: ')])
# vocabulary from the cleaner books, to catch misprints and restore the hamza
VOC=collections.Counter(); sk=lambda w: re.sub('[إأآٱ]','ا',w).replace('ى','ي').replace('ة','ه').replace('ؤ','و').replace('ئ','ي').replace('ء','')
def toks(t): return re.findall('[\u0621-\u064a]+',re.sub('[\u064b-\u065f\u0670\u0640]','',t))
for a in d['data']:
  for m in a['meanings']:
    if m['book_info']['id']!=208:
      for g in m['words']: VOC.update(toks(g['meaning'])); VOC.update(toks(g['text']))
for h,t in E.items(): VOC.update(toks(t))
for v in W.values():
  for w in v: VOC.update(toks(w[1]['rasm_imlai']))
SK=collections.defaultdict(collections.Counter)
for w,c in VOC.items(): SK[sk(w)][w]+=c
fixed=collections.Counter(); unk=collections.Counter()
def spell(t):
  ok=True
  def f(m):
    nonlocal ok
    w=m[0]; s=SK.get(sk(w))
    if not s:
      for p in ('وال','ال','و','ف','ب','ل','ك'):
        if w.startswith(p) and SK.get(sk(w[len(p):])):
          s2=SK[sk(w[len(p):])]; b,c=s2.most_common(1)[0]
          if c/sum(s2.values())>=.97 and c>=3 and p in('وال','ال','و','ب','ف','ك'):
            if p+b!=w: fixed[(w,p+b)]+=1
            return p+b
          return w
      ok=False; unk[w]+=1; return w
    b,c=s.most_common(1)[0]
    if b!=w and c/sum(s.values())>=.97 and c>=3: fixed[(w,b)]+=1; return b
    return w
  t=re.sub('[\u0621-\u064a]+',f,t); return t if ok else None
AL=re.compile(r'الله|النبي|محمد|رسول|صلى|عباس|قال |اللهم|قتيبه|الزجاج|الايه|نزلت|القران')
BADREF={(3,115),(1,1),(2,148),(4,79),(9,8),(21,104),(2,6),(2,128),(2,19)}
G3=collections.defaultdict(list); c3=collections.Counter()
for k,v in G2.items():
  for b,i,j,h,t in v:
    if b==208:
      if len(h.split())>3 or len(t)>70 or AL.search(bare(t)) or bare(h) in ('الم','الر','المر','المص','طه','يس','ص','ق','ن','حم','طس','طسم','كهيعص'): c3['208']+=1; continue
      t=spell(t)
      if not t: c3['typo']+=1; continue
    elif k in BADREF: c3['ref']+=1; continue
    t=re.sub(r'^(?:أي|اي|اى|يعني)[:،]? ','',t)
    if len(bare(t))<2: continue
    if bare(t)==bare(h): continue
    G3[k].append([b,i,j,h,t])
