"""Writes src/content/meanings.json and docs/hidden-meanings.json from open copies of three old books.

Ibn al-Haim (al-Tibyan) and Ibn al-Jawzi (Tadhkirat al-Arib) are linked to the words they explain; al-Raghib (al-Mufradat) gives a short
verbatim opening definition of the word itself, chosen by root and vowels and then read one by one (rej.py lists what was refused, hand.py what was
picked by hand). creed.py leaves out every word that speaks of Allah, His names or His attributes: the app shows only al-Tafsir al-Muyassar there.

Run: python3 -I scripts/meanings/build.py . DATA
DATA holds meanings.json.gz and morphology.json.gz (quranpedia.net/dumps), roots.json (arabic-roots, GPL-3.0) and pages/NNN.words.json (fetch-pages.mjs).
"""
import sys, os
HERE=os.path.dirname(os.path.abspath(__file__)); DATA=sys.argv[2]
Q8=1
exec(open(HERE+'/g8.py').read())
defs=sorted(set(RT.values()),key=lambda t:(-collections.Counter(RT.values())[t],t)) if False else list(dict.fromkeys(RT[k] for k in sorted(RT)))
ix={t:i for i,t in enumerate(defs)}
ay={};wd={}
CUT2={(2,260):'أملهنّ',(38,3):'ليس حين فرار',(9,114):'وفرقا'}
for k in sorted(FIN):
  L=sorted(FIN[k],key=lambda x:(x[0]!=327,x[1])); s=set(); o=[]
  for b,i,j,h,t in L:
    if k==(2,48) and 'تقبل' in h: continue   # another reading
    if k in CUT2 and CUT2[k] in t: t=t[:t.index(CUT2[k])+len(CUT2[k])]
    if (i,j,t) in s: continue
    s.add((i,j,t)); o.append([i,j,h,t,0 if b==327 else 1])
  ay[f'{k[0]}:{k[1]}']=o
for k in sorted(RT): wd.setdefault(f'{k[0]}:{k[1]}',[]).extend([k[2],ix[RT[k]]])
json.dump({'books':['التبيان في تفسير غريب القرآن، ابن الهائم (ت 815هـ)','تذكرة الأريب في تفسير الغريب، ابن الجوزي (ت 597هـ)','المفردات في غريب القرآن، الراغب الأصفهاني (ت 502هـ)'],'through':'quranpedia.net 2026-12-22','ayat':ay,'roots':defs,'words':wd},open(sys.argv[1]+'/src/content/meanings.json','w'),ensure_ascii=False,separators=(',',':'))
hid=collections.defaultdict(list)
for k in sorted(MW):
  if hidden(k) and (Rg(k) or any(x[1]<=k[2]<=x[2] for x in G.get(k[:2],[]))): hid[k[:2]].append(k[2])
json.dump({'note':'Words left without a word meaning because they speak of Allah, His names or His attributes. The card shows only al-Tafsir al-Muyassar there. Surah:ayah -> word numbers.','places':{f'{a}:{b}':v for (a,b),v in hid.items()}},open(sys.argv[1]+'/docs/hidden-meanings.json','w'),ensure_ascii=False,separators=(',',':'))
w=set((k[0],k[1],i) for k,v in FIN.items() for x in v for i in range(x[1],x[2]+1))
print('gharib',sum(map(len,ay.values())),'haim',sum(x[4]==0 for v in ay.values() for x in v),'jawzi',sum(x[4]==1 for v in ay.values() for x in v),'roots',len(defs),'words with any',len(w|set(RT)),'gharib words',len(w),'raghib words',len(RT),'hidden ayat',len(hid),'words',sum(map(len,hid.values())))
for r in ((7,54,None),(20,39,None),(5,64,None),(48,10,None),(2,255,None),(57,3,None),(67,1,None),(112,2,None)): print(r[:2],hid.get(r[:2]),ay.get(f'{r[0]}:{r[1]}'),[(MW[(r[0],r[1],a)]['t'],defs[b]) for a,b in zip(wd.get(f'{r[0]}:{r[1]}',[])[::2],wd.get(f'{r[0]}:{r[1]}',[])[1::2])])
