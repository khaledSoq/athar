export type Lang = 'ar' | 'en'
const D = {
  app: ['أثر', 'Athar'],
  today: ['اليوم', 'Today'], garden: ['البستان', 'Garden'], dhikr: ['الأذكار', 'Adhkar'], duas: ['الأدعية', 'Duas'], me: ['ملفي', 'Me'],
  fajr: ['الفجر', 'Fajr'], dhuhr: ['الظهر', 'Dhuhr'], asr: ['العصر', 'Asr'], maghrib: ['المغرب', 'Maghrib'], isha: ['العشاء', 'Isha'],
  jumuah: ['الجمعة', 'Jumuah'],
  w_fajr: ['وقت الفجر', 'Fajr time'], w_morning: ['بعد الشروق', 'After sunrise'], w_dhuhr: ['وقت الظهر', 'Dhuhr time'], w_asr: ['وقت العصر', 'Asr time'], w_maghrib: ['وقت المغرب', 'Maghrib time'], w_isha: ['وقت العشاء', 'Isha time'],
  draft: ['مسودة للتجربة، لم يراجعها عالم بعد.', 'Test draft. Not yet reviewed by a scholar.'],
  // onboarding
  hi: ['دقائق قليلة مع كل صلاة', 'A few minutes with each prayer'],
  hi2: ['حفظ، ثم مراجعة، ثم عودة إلى يومك.', 'Memorize, review, then get back to your day.'],
  yourCity: ['المدينة', 'City'], cityWhy: ['لحساب أوقات الصلاة على الجهاز. لا نستخدم موقعك.', 'Prayer times are calculated on your phone. Your location is never used.'],
  known: ['ما الذي تحفظه من هذه السور؟', 'Which of these do you already know by heart?'],
  knownWhy: ['سنراجعها معًا أولًا، ثم تُزرع في بستانك.', 'You will recite these first, then they grow in your garden.'],
  next: ['التالي', 'Next'], start: ['لنبدأ', 'Start'], back: ['رجوع', 'Back'],
  privacy: ['كل ما تكتبه وتنجزه يبقى على هذا الجهاز.', 'Everything you write and finish stays on this phone.'],
  // today
  learnTask: ['حفظ جديد', 'Learn a new passage'], practiceTask: ['ما الكلمة التالية؟', 'What comes next?'], recallTask: ['تسميع من الذاكرة', 'Recite from memory'], closeTask: ['ختام اليوم', 'Close the day'],
  learnBtn: ['ابدأ الحفظ', 'Start learning'], practiceBtn: ['ابدأ التمرين', 'Start practice'], recallBtn: ['ابدأ التسميع', 'Start reciting'], closeBtn: ['اختم اليوم', 'Close the day'],
  restT: ['لا شيء عليك الآن', 'Nothing to do right now'], restB: ['الموعد القادم مع {p}، {t}.', 'Next up at {p}, {t}.'],
  closedT: ['انتهى يومك هنا', 'Your day here is done'], closedB: ['نلتقي مع الفجر، {t}.', 'See you at Fajr, {t}.'],
  planLine: ['خطتك اليوم: بعد {p}، {a}.', 'Your plan today: after {p}, {a}.'],
  afterPrayer: ['بعد صلاة {p}', 'After {p}'], adhkar: ['أذكار بعد الصلاة', 'Adhkar after prayer'], adhkarDone: ['تمت الأذكار', 'Adhkar done'],
  rawatib: ['السنن الرواتب', 'Sunnah rawatib'], rakahs: ['{n} من ١٠ ركعات اليوم', '{n} of 10 rak‘ahs today'],
  before: ['ركعتان قبل {p}', '2 before {p}'], after: ['ركعتان بعد {p}', '2 after {p}'],
  rawatibSrc: ['حديث ابن عمر، عمدة الفقه ص ٢٧', 'Hadith of Ibn Umar, ‘Umdat al-Fiqh p. 27'],
  // learn
  listen: ['الاستماع', 'Listen'], meaning: ['المعنى', 'Meaning'], why: ['سبب النزول', 'Why it was revealed'], recite: ['التثبيت', 'Make it stick'],
  playAll: ['استماع للمقطع كاملًا', 'Play the whole passage'], stop: ['إيقاف', 'Stop'], tapAyah: ['المس آية لسماعها وحدها.', 'Tap an ayah to hear it alone.'],
  audioErr: ['التلاوة تحتاج إلى اتصال بالإنترنت.', 'Recitation needs an internet connection.'],
  reciter: ['التلاوة: محمود خليل الحصري', 'Recitation: Mahmoud Khalil Al-Husary'],
  srcAr: ['التفسير الميسر، من QuranEnc.com', 'Al-Tafsir al-Muyassar, from QuranEnc.com'],
  srcEn: ['ترجمة مركز نور إنترناشونال (صحيح إنترناشونال)، الإصدار {v}، من QuranEnc.com', 'Translation: Noor International Center (Saheeh International), version {v}, from QuranEnc.com'],
  notes: ['الحواشي', 'Footnotes'],
  roundT: ['الجولة {n} من ٣', 'Round {n} of 3'], roundB: ['اقرأ بصوت مسموع. اضغط مطولًا على الفراغ لرؤية الكلمة.', 'Read aloud. Hold a gap to see the word.'],
  readIt: ['قرأتها', 'I read it'],
  plantedT: ['زُرعت {s}', '{s} is planted'], plantedB: ['أول تسميع لها غدًا.', 'You will recite it for the first time tomorrow.'],
  done: ['تم', 'Done'], close: ['إغلاق', 'Close'],
  // practice
  practiceB: ['اختر الكلمة التالية في الآية.', 'Choose the next word of the ayah.'], tryAgain: ['ليست هذه، جرّب غيرها.', 'Not that one, try another.'],
  practiceDoneT: ['اكتمل المقطع', 'Passage complete'], practiceDoneB: ['{n} من {m} كلمة من أول مرة.', '{n} of {m} words right the first time.'],
  // recall
  recallB: ['سمّع المقطع كاملًا بصوت مسموع. اضغط مطولًا إن احتجت إلى كلمة.', 'Recite the whole passage aloud. Hold a gap if you need a word.'],
  recited: ['سمّعتها', 'I recited it'], markT: ['أي الكلمات فاتتك؟', 'Which words did you miss?'], markB: ['المس كل كلمة نسيتها أو أخطأت فيها. الكلمات التي كشفتها محددة.', 'Tap each word you forgot or got wrong. Words you peeked at are already marked.'],
  save: ['حفظ النتيجة', 'Save result'], resT: ['{p} من الكلمات من الذاكرة', '{p} of the words from memory'],
  resB: ['المراجعة القادمة: {d}.', 'Next review: {d}.'],
  teacher: ['التطبيق لا يصحح التجويد. اقرأ على معلم متى استطعت.', 'The app cannot correct tajwid. Recite to a teacher when you can.'],
  // adhkar
  tapCount: ['المس الدائرة للعد', 'Tap the circle to count'], undo: ['تراجع', 'Undo'], ourWords: ['المعنى بصياغتنا', 'Meaning in our own words'],
  adhkarEnd: ['تقبّل الله', 'May Allah accept it'], adhkarEndB: ['اكتملت {s}.', 'You finished: {s}.'],
  openNow: ['أبواب مفتوحة الآن', 'Open now'], ofDay: ['ذكر اليوم', 'Dhikr of the day'], saidIt: ['تم', 'Done'],
  s_morning: ['أذكار الصباح', 'Morning adhkar'], s_evening: ['أذكار المساء', 'Evening adhkar'], s_sleep: ['أذكار النوم', 'Adhkar before sleep'],
  nextDoor: ['{s} تُفتح مع {p}، {t}.', '{s} open at {p}, {t}.'],
  g_daily: ['الصباح والمساء', 'Morning and evening'], g_any: ['في كل وقت', 'Any time'], g_after: ['بعد الصلاة', 'After prayer'], g_prayer: ['الأذان والوضوء والمسجد', 'Adhan, wudu and mosque'], g_salah: ['داخل الصلاة', 'Inside the prayer'], g_night: ['النوم والليل', 'Sleep and night'], g_home: ['البيت والطعام واللباس', 'Home, food and clothes'], g_people: ['مع الناس', 'With people'], g_hardship: ['الهم والشدة والخبر', 'Worry, hardship and news'], g_travel: ['السفر والطقس والطريق', 'Travel, weather and the road'], g_seasons: ['رمضان والحج والعمرة', 'Ramadan, Hajj and Umrah'],
  dhikrIntro: ['أذكار ثابتة حسب المناسبة، ومعها الفضل إن ورد في الحديث. الأجر والقبول عند الله، والتطبيق لا يحسب أجرك.', 'Authentic adhkar by occasion, with the reward where the hadith reports one. Reward and acceptance are with Allah, and the app never counts yours.'],
  reward: ['الفضل', 'Reward'], times: ['{n} مرات', '{n} times'], timesMany: ['{n} مرة', '{n} times'], countIt: ['ابدأ العد', 'Count it'],
  ofN: ['{n} من {m}', '{n} of {m}'], short: ['مختصرة، {n}', 'Short, {n}'], full: ['كاملة، {n}', 'Full, {n}'], occasions: ['كل المناسبات', 'All occasions'],
  find: ['ابحث: مطر، سفر، خوف', 'Search: rain, travel, fear'], found: ['النتائج: {n}', 'Results: {n}'], noHit: ['لا نتائج. جرّب كلمة أخرى.', 'No results. Try another word.'],
  salahNote: ['ثبتت لكل موضع صيغ متعددة، ولا يلزم جمعها. والواجب عند الحنابلة التسبيح مرة في الركوع ومرة في السجود، و«رب اغفر لي» بين السجدتين. ابن قدامة، عمدة الفقه ص ٢٦.', 'Several wordings are authentic for each place, and you need not join them. In the Hanbali school the tasbih once in ruku‘ and once in sujud, and “my Lord, forgive me” between the two sujuds, are obligatory. Ibn Qudamah, ‘Umdat al-Fiqh, p. 26.'],
  // duas
  duasIntro: ['{q} دعاء من القرآن و{h} من السنة، حسب حاجتك. ولك أن تدعو بكلماتك أيضًا.', '{q} from the Quran and {h} from the Sunnah, by what you need. You can always ask in your own words too.'],
  findDua: ['ابحث: والدي، علم، خوف', 'Search: parents, knowledge, fear'], allDuas: ['كل الأدعية', 'All duas'], byNeed: ['حسب حاجتك', 'By what you need'],
  fromQuran: ['من القرآن', 'From the Quran'], fromSunnah: ['من السنة', 'From the Sunnah'], fromAdhkar: ['من تبويب الأذكار', 'Also in Adhkar'],
  myDuas: ['أدعيتي', 'My duas'], myDuasB: ['محفوظة على هذا الجهاز فقط.', 'Saved on this phone only.'], myDuasEmpty: ['لم تحفظ دعاء بعد. افتح أي دعاء واضغط «احفظه في أدعيتي».', 'Nothing saved yet. Open any dua and tap “Save to my duas”.'],
  saveDua: ['احفظه في أدعيتي', 'Save to my duas'], unsaveDua: ['محفوظ، اضغط لإزالته', 'Saved. Tap to remove'], tafsirOf: ['التفسير الميسر', 'Tafsir'], saidOfIt: ['ما ورد فيه', 'What the hadith says'],
  manners: ['آداب الدعاء وأوقاته', 'Manners and times of dua'], mannersHow: ['كيف تدعو', 'How to ask'], mannersWhen: ['متى تدعو', 'When to ask'],
  d_forgive: ['المغفرة والتوبة', 'Forgiveness and repentance'], d_guide: ['الهداية والثبات', 'Guidance and a firm heart'], d_study: ['العلم والدراسة', 'Knowledge and study'], d_family: ['الوالدان والأهل والناس', 'Parents, family and others'], d_worry: ['الهم والفرج والصبر', 'Worry, relief and patience'], d_protect: ['العافية والحماية', 'Health and protection'], d_character: ['الخلق والقبول', 'Good character and acceptance'], d_provision: ['الرزق والدَّين', 'Provision and debt'], d_hereafter: ['الجنة والآخرة', 'Paradise and the Hereafter'], d_all: ['أدعية جامعة', 'Comprehensive duas'],
  timing: ['الصباح من الفجر إلى طلوع الشمس، والمساء من العصر إلى الغروب. ابن القيم، الوابل الصيب ص ٢٣٩.', 'Morning is Fajr to sunrise and evening is Asr to sunset. Ibn al-Qayyim, al-Wabil al-Sayyib, p. 239.'],
  gradeNote: ['درجات الأحاديث خارج الصحيحين منقولة من الطبعات، ويراجعها العالم.', 'Grades outside Bukhari and Muslim are quoted from the printed editions, for the scholar to confirm.'],
  returnT: ['أهلًا بعودتك', 'Good to see you'], returnB: ['لم يضع شيء هنا، ولعلك كنت في خير بدون التطبيق. ابدأ بشيء صغير.', 'Nothing here was lost, and you may have been doing good without the app. Start with one small thing.'],
  palmNote: ['نخيل البستان تذكير فقط، لا أجر.', 'These palms are only a reminder, not a reward.'],
  // close
  closeQ: ['ما الذي بقي معك من اليوم؟', 'What stayed with you today?'], optional: ['اختياري، ويبقى على جهازك', 'Optional, and stays on your phone'],
  planQ: ['خطة صغيرة للغد', 'A small plan for tomorrow'], ifI: ['إذا انتهيت من صلاة', 'When I finish'], thenI: ['فسوف', 'I will'],
  a_adhkar: ['أقول أذكار الصلاة', 'say the adhkar'], a_review: ['أراجع مقطعًا', 'review one passage'], a_parents: ['أساعد والديّ في شيء', 'help my parents with something'], a_read: ['أقرأ صفحة من القرآن', 'read a page of Quran'], a_early: ['أستعد للصلاة القادمة مبكرًا', 'get ready early for the next prayer'],
  // garden
  gardenEmpty: ['بستانك ينتظر أول نخلة', 'Your garden is waiting for its first palm'], gardenEmptyB: ['كل مقطع تحفظه يصبح نخلة.', 'Each passage you memorize becomes a palm.'],
  dueNow: ['للمراجعة', 'To review'], notPlanted: ['لم تُزرع بعد', 'Not planted yet'],
  gardenHow: ['حال النخلة من آخر تسميع لها. الغياب لا يذبلها.', 'A palm shows your last recital. Time away never makes it wilt.'],
  lastRecall: ['آخر تسميع', 'Last recital'], nextReview: ['المراجعة القادمة', 'Next review'], notYet: ['لم يُسمَّع بعد', 'Not recited yet'],
  reciteNow: ['تسميع الآن', 'Recite now'], practiseIt: ['تمرين', 'Practise'], readIt2: ['المعنى والاستماع', 'Listen and meaning'],
  todayW: ['اليوم', 'today'], tomorrow: ['غدًا', 'tomorrow'],
  // me
  meter: ['{n} من آخر ٣٠ يومًا', '{n} of the last 30 days'], meterB: ['اليوم الفائت فراغ واحد، ولا يعيد شيئًا إلى الصفر.', 'A missed day is one gap. Nothing goes back to zero.'],
  deeds: ['أعمال بينك وبين الله', 'Between you and Allah'], deedsB: ['سجل خاص لا يراه أحد ولا يُحسب في أي نتيجة.', 'A private list. Nobody sees it and it never counts toward a score.'],
  deedPh: ['عمل خير صغير', 'A small good deed'], add: ['إضافة', 'Add'], remove: ['حذف', 'Remove'],
  settings: ['الإعدادات', 'Settings'], language: ['اللغة', 'Language'],
  sources: ['المصادر', 'Sources'], erase: ['محو كل بياناتي', 'Erase all my data'], eraseQ: ['سيُمحى كل شيء من هذا الجهاز ولا يمكن استرجاعه.', 'This removes everything from this phone and cannot be undone.'], eraseYes: ['نعم، امحُ كل شيء', 'Yes, erase everything'], cancel: ['إلغاء', 'Cancel'],
  timesNote: ['الأوقات محسوبة على الجهاز وقد تختلف دقيقة عن تقويم مسجدك.', 'Times are calculated on your phone and may differ by a minute from your mosque.'],
  srcText: ['نص القرآن وخطه: مجمع الملك فهد لطباعة المصحف الشريف، عبر QuranEnc.com', 'Quran text and font: King Fahd Glorious Quran Printing Complex, through QuranEnc.com'],
  srcAudio: ['التلاوة: محمود خليل الحصري، عبر islamic.network', 'Recitation: Mahmoud Khalil Al-Husary, through islamic.network'],
  saveFail: ['تعذر حفظ التقدم على هذا الجهاز. تأكد من أن المتصفح ليس في وضع التصفح الخاص.', 'Progress could not be saved on this phone. Check that the browser is not in private mode.'],
  preview: ['للتجربة: عرض وقت آخر', 'For testing: show another time'], realTime: ['الوقت الفعلي', 'Real time'], hidden: ['كلمة مخفية، اضغط مطولًا لرؤيتها', 'Hidden word, hold to see it'],
  ayat: ['الآيات {a}–{b}', 'Ayat {a}–{b}'],
} satisfies Record<string, [string, string]>
export type Key = keyof typeof D
export const num = (n: number | string, l: Lang) => (l === 'ar' ? String(n).replace(/\d/g, (d) => '٠١٢٣٤٥٦٧٨٩'[+d]) : String(n))
export function tr(l: Lang) {
  return (k: Key, v: Record<string, string | number> = {}) =>
    D[k][l === 'ar' ? 0 : 1].replace(/\{(\w+)\}/g, (_, x) => (typeof v[x] === 'number' ? num(v[x], l) : String(v[x] ?? '')))
}
export type T = ReturnType<typeof tr>
export const clock = (d: Date, tz: string, l: Lang) =>
  new Intl.DateTimeFormat(l === 'ar' ? 'ar-SA-u-ca-gregory-nu-arab' : 'en-GB', { hour: 'numeric', minute: '2-digit', hour12: true, timeZone: tz }).format(d)
