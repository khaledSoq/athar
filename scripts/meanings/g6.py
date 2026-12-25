exec(open(HERE+'/clean.py').read())
KEEP=set(int(x) for x in "0 9 11 12 14 19 21 22 23 26 27 28 29 32 33 37 39 40 42 43 44 49 50 52 53 54 56 57 58 59 60 62 63 64 66 67 69 73 75 79 80 82 86 90 93 95 96 100 101 103 104 107 108 109 111 119 120 122 123 125 126 129 131 139 140 147 150 153 154 156 157 159 160 162 163 164 165 166 172 173 176 178 180 181 182 183 192 199 200 203 204 205 207 208 216 218 228 229 237 238 239 241 242 244 246 247 251 254 262 264 265 267 268 272 273 275 277 279 283 286 287 294 295 298 299 300 303 308 310 311 320 322 323 324 325 328 329 330 334 336 339 340 341 342 345 349 350 351 353 354 359 365 366 367 368 370 371 373 374 376 377 379 386 387 392 393 396 397 399 400 403 406 407 408 410 411 417 419 421 423 428 433 434 435 436 439".split())
J=[tuple([tuple(o[0])]+o[1:]) for n,o in enumerate(json.load(open(HERE+'/jz.json'))) if n in KEEP]
FIN=collections.defaultdict(list)
for k,v in G3.items():
  for x in v:
    if x[0]==327: FIN[k].append(x)
for k,i,h,t in J:
  if not hidden((k[0],k[1],i)): FIN[k].append([208,i,i,h,t])
QUIRK={('أُمَّة',(11,8)),('أُمَّة',(12,45)),('أُمَّة',(16,120)),('أُمَّة',(43,22)),('أُمَّة',(43,23)),('أُمَّة',(28,23)),('أُمَّة',(6,38))}
RT={}
for k,v in MW.items():
  g=Rg(k)
  if g and not hidden(k) and (v['lem'],k[:2]) not in QUIRK:
    t=tidy(g[1]) if len(g[1])>3 else g[1]
    if DROP.search(bare(t)) and re.search('المعتزل|ذاته|قدرته|استول|جسم|تجسيم',bare(t)): print('raghib check',k,t)
    RT[k]=t.rstrip('.،؛: ')
if __name__=='__main__' and not globals().get('Q6'):
  w=set((k[0],k[1],i) for k,v in FIN.items() for x in v for i in range(x[1],x[2]+1))
  print('gharib entries',sum(map(len,FIN.values())),'words',len(w),'raghib',len(RT),'union',len(w|set(RT)),'of',len(MW))
  a=set(k[:2] for k in w|set(RT)); print('ayat with any',len(a))
  print('union text words, distinct word forms', len({MW[k]['t'] for k in (w|set(RT)) if k in MW}))
  f=[(k,x[3],x[4]) for k,v in sorted(FIN.items()) for x in v if x[0]==327]
  import random; random.seed(11)
  for z in random.sample(f,110): print(z[0],z[1],'=',z[2])
