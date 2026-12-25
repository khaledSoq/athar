# أثر (Athar)

A phone app for Muslim teens (13 to 18) that ties short Quran memorization and daily adhkar to the five prayers. Arabic and English.

> **Test draft.** No scholar has reviewed the religious content yet. Do not share it as a finished product.

## What works now (Stage 1)

- **Today**: one task for the current prayer time. Learn at Fajr, next-word practice at Dhuhr and Asr, recital from memory at Maghrib, close the day at Isha with a plan for tomorrow, which shows the next day as a list to tick. Sunnah rawatib beside it.
- **Open now**: the adhkar whose time is now, each with the reward reported for it and its source. Morning adhkar open at Fajr, evening adhkar at Asr, sleep adhkar at Isha. A closed set disappears without a "you missed it" message.
- **Adhkar**: 159 entries in 11 occasions, with search. Each has its counter under it, on the same page. 55 have a reward reported in the hadith, and it is shown only on those. Always open.
- **Duas**: 48 from the Quran and 43 from the hadith in ten sections by need, with search, a private "My duas" list and a page on the manners and times of dua. No counter: these are for asking. Duas already in Adhkar are linked, not copied.
- **Short or full**: the morning, evening, sleep and after-prayer sets open as a short set, with the full set one tap away.
- **Learn**: 111 short lessons with recall questions that are never scored. *Foundations*: *Thalathat al-Usul* by Muhammad ibn Abd al-Wahhab in his own words, and islam, iman and ihsan with the hadith of Jibril. *The five pillars*: the shahadah, prayer (purification, times, conditions, how to pray, slips, travel), zakah, fasting, and hajj and umrah step by step. *Hadith, daily fiqh and manners*: al-Nawawi's Forty, one hadith in each lesson, 14 lessons on daily rulings and 13 on manners. Rulings are Hanbali, with the page under each one.
- **Play**: five short games and five journeys. *Who am I?*: a hundred people from Muslim history. Each has an opening line, four names and three hints; a hint takes a quarter of the points, and the person's story comes before the next one. No one returns until all hundred have come. *Minute race*: right or wrong, for one minute. *Trivia*: ten questions from a chosen topic, with three helps. *Put in order*: tap what comes first, then the next. *Who said it?*: a whole hadith with no clock, and four companions; choose the one who narrated it. Learning the Quran by heart stays apart, with no timer and no points. The journeys are the Hijrah, the prophets, the Prophet's ﷺ life, the companions and caliphs, and Muslim history: 34 stops, each with a short story, a few questions and up to three stars. After every round each question opens to its answer, its story and its source, with a way to read more.
- **What the games will not do**: points are for knowledge and speed only. Prayer, dhikr and good deeds never earn any. There are no loot boxes, paid chances, public rankings or losses for a missed day. The game pauses when a prayer time comes in, and suggests a rest after twenty minutes in a day. Taps make a knock, not music.
- **Zakat calculator**: money, trade goods, money owed to you, gold by karat and silver. It shows each step. Worn gold and debts can be counted either way, because scholars differ. Nothing typed is saved or sent. Shares, crops and livestock are not covered.
- **Mushaf**: the 604 pages of the Madinah mushaf as printed, with tajweed colours on by default and their key under the page, or one tap away on a small screen. Swipe to turn, an index by surah and juz, two larger text sizes, a bookmark. It opens at the page where it was left. Tap a word for its meaning, the tafsir of its ayah and its tajweed rules. Listen to one ayah, or from it to the end of the surah, by al-Husary, murattal or mujawwad: the page follows, and listening can go on later from the same ayah. Reading and listening earn no points.
- **Garden** (inside Learn): the whole Quran as thirty groves, one for each juz. A short surah is one palm, and a long one has a palm for each page of the Madinah mushaf. Inside, the text is cut into short passages of about 20 words. A palm grows with reviews at 1, 3, 7, 14, 21 and 30 days. Time away never makes it wilt.
- **Recording**: while reciting from memory you can record yourself and hear it once the words are shown. It stays in memory and is erased when you leave the page.
- **Reminders** (Android app): prayer times, morning, evening and sleep adhkar, and closing the day after Isha. The sound is the phone's own tone, the takbir of al-Masjid al-Haram or al-Masjid al-Nabawi, vibration, or none. All off until chosen, planned on the phone for 30 days ahead, and never worded as blame.
- **Place**: a city from the list, or the phone's approximate place, asked for only on a tap. It is kept on the phone and updated when the app opens. Precise and background location are never requested.
- **Qibla**: a compass corrected to true north with the World Magnetic Model, without internet. It asks for calibration when the reading is poor, and tells people near the Ka'bah to follow the mosque instead.
- **Feedback**: testers write a note and send it themselves through the phone's share sheet.
- **Me** (a button on top of Today): the last 30 days, each opening to what was done, planned and written that day, a private list of good deeds encrypted with a PIN, language, city, sources, erase everything.
- Works offline after the first visit, except recitation audio.

The Quran text, tafsir and translation are from QuranEnc, compared with Quran.com (letters, vowels, pages, juz) and AlQuran Cloud (letters, pages, juz) on all 6,236 ayat. Long ayat are cut only at a pause mark where stopping is allowed.

## Privacy

No accounts or analytics. Location is optional, approximate and never leaves the phone. See `public/privacy.html`. Everything stays in the browser's storage on the device. The page's security policy allows one outside host, for recitation audio, and only after the teen taps play.

## Run it

```
npm install
npm run dev      # local copy
npm test         # logic and content tests
npm run build    # type check and production build
npm run content  # fetch the ayat used in duas and lessons again and compare the sources
npm run mushaf   # the same for the whole Quran in the garden
npm run pages    # open the packed mushaf pages (runs by itself before dev, test, build and android)
```

`npm run content` stops if the letters differ between QuranEnc, AlQuran Cloud and Quran.com, or if the vowels differ between QuranEnc and Quran.com.

## Android

```
npm run android                      # web files for the app, then copies them into android/
cd android && ./gradlew assembleDebug
```

The *Android test build* workflow builds the test APK on GitHub, installs it on an emulator and walks through it with `scripts/android-check.mjs`. The test build is a separate app, `io.github.khaledsoq.athar.test`, signed with a public test key. The store app is `io.github.khaledsoq.athar` and needs a private key that must never be put in this repository.

## Sources

| Content | Source |
|---|---|
| Quran text | King Fahd Glorious Quran Printing Complex, through QuranEnc.com |
| Mushaf pages | King Fahd Glorious Quran Printing Complex, Madinah mushaf, Hafs, 1441 print, as vector pages with letter layers by [quran.ws](https://quran.ws) v0.8.0, drawn by its open-source engine. All 6,236 ayat were compared with the app's own text: the letters are the same. 56 ayat stand one page away from where Quran.com, which follows an older print, puts them |
| Tajweed colours | The letters and their rules: Quran.com's 17 classes, from `@quran.ws/tajweed-schemes` 0.3.0, not edited. Compared with the Quran.com API here: 5,960 ayat have exactly the same set of rules, and the publisher lists the reasons for the rest. The colours themselves and the grouping under eight names are ours |
| Word meanings | Three old books in the public domain. In the ayah: Ibn al-Haim (d. 815), *al-Tibyan fi Tafsir Gharib al-Quran*, 2,091 meanings, and Ibn al-Jawzi (d. 597), *Tadhkirat al-Arib*, 184 more. The word itself: al-Raghib (d. 502), *al-Mufradat*, 728 short definitions. Together they explain 16,229 of 77,429 words. The rest show the tafsir alone. Texts from quranpedia.net (2026-12-22) and the arabic-roots data; roots from corpus.quran.com; built by `scripts/meanings/build.py`. The words are the books' own, cut short. Where a book's meaning is long, unclear, a report without a grade, or a misprint, it is left out |
| Arabic meaning | Al-Tafsir al-Muyassar, through QuranEnc.com |
| English meaning | Saheeh International, Noor International Center, v1.1.2, through QuranEnc.com |
| Reasons for revelation | Al-Wadi'i, *Al-Sahih al-Musnad min Asbab al-Nuzul*, pp. 233 and 238 |
| Adhkar after prayer | Sahih Muslim 591 and 597. English meanings are our own words |
| Adhkar and rewards | Bukhari, Muslim, al-Tirmidhi, Abu Dawud and Ibn Majah, and six entries quoted from *Hisn al-Muslim* with the grading it cites. *Hisn al-Muslim* was also the checklist of occasions. Each entry in `src/content/adhkar.json` has its hadith number, and the book and page id where it was read in the Dalail library |
| Quranic duas | Cut from the ayat by `scripts/quran-duas.mjs`, after the same three-source check as the passages. English is Saheeh International, quoted in part with its words unchanged and footnote numbers removed |
| Hadith duas and manners of dua | `src/content/duas.json`: Bukhari, Muslim, the four Sunan, Musnad Ahmad and *al-Adab al-Mufrad*, each with its number, grade and the page where it was read. Al-Qahtani's *al-Du'a min al-Kitab wa al-Sunnah* was the checklist only |
| Morning and evening times | Ibn al-Qayyim, *al-Wabil al-Sayyib*, p. 239 |
| Thalathat al-Usul, Conditions of Prayer | Muhammad ibn Abd al-Wahhab, the edition printed with *Shurut al-Salah* and *al-Qawa'id al-Arba'*. The page is under each quotation. Ayat inside it are replaced with the checked Quran text, cut by `scripts/quran-lessons.json`. English is our own |
| Commentary and fatwas | Ibn Uthaymin: *Sharh Thalathat al-Usul*, *Fatawa Arkan al-Islam*, *Zakat al-Huli* |
| Rulings in the lessons | Ibn Qudamah, *'Umdat al-Fiqh*, in our own words with the page. Al-Hajjawi, *Zad al-Mustaqni'*, p. 94, for the pillars of hajj and umrah. Al-Buhuti, *al-Rawd al-Murbi'*, p. 208, for joining gold and silver |
| Al-Nawawi's Forty | The Arabic wording is the critical edition of *al-Arba'in al-Nawawiyyah* (Dalail book 12836). Vowels and numbers come from the matching hadiths in an open dataset of the six books ([hadith-api](https://github.com/fawazahmed0/hadith-api)). Words the dataset lacks were vowelled by hand, and the narrators' names are left bare. English is our own |
| What each of the Forty teaches | Isma'il al-Ansari, *al-Tuhfah al-Rabbaniyyah*, in our own words with the page. Gradings of nos. 30 and 41: Ibn Rajab, *Jami' al-'Ulum wa al-Hikam* 2/150 and 2/394-395 |
| Hadiths in daily fiqh and manners | Cut from the same dataset by number. Those outside al-Bukhari and Muslim carry al-Albani's grading from it |
| Manners | Salih al-'Usaymi, *Sharh al-Adab al-'Asharah*, in our own words with the page. The mosque, parents, friends and phones are our own arrangement of ayat and hadiths |
| Daily fiqh, other sources | Signs of puberty: Ibn Uthaymin, *Fiqh al-'Ibadat*, p. 129. Quran on a phone: *Fatawa al-Shabakah al-Islamiyyah* 2/493. Touching the mushaf and janabah: *Zad al-Mustaqni'*, p. 32 |
| Conditions of the shahadah | Hafiz al-Hakami, *Ma'arij al-Qabul* 2/419-424 |
| Rawatib | Ibn Qudamah, *'Umdat al-Fiqh*, p. 27 (Hanbali) |
| Games: questions, stories and order puzzles | `src/content/play.json`, 172 questions plus the recall questions of the lessons. Most rest on a numbered hadith of al-Bukhari or Muslim, or an ayah, and the words that prove each answer were checked in the source. A few come from al-Tirmidhi, Abu Dawud and Ibn Majah, with al-Albani's grading |
| Games: the Prophet's ﷺ life | Ibn Kathir, *al-Fusul fi al-Sirah*, where the hadith books are silent, and Ibn al-Jawzi, *Talqih Fuhum Ahl al-Athar* |
| Who am I?: a hundred people | Al-Zirikli, *al-A'lam* (Dalail book 12286), volume and page under each story, with numbered hadiths of al-Bukhari and Muslim for the companions, Ibn Sa'd for Sumayyah, and Ibn Taghribirdi and Ibn Kathir for the later rulers. Told in our own words, always in the third person |
| Who said it?: 56 hadiths | Cut whole from the hadith dataset by number, or taken from the lessons. All but three are in al-Bukhari or Muslim, and those three carry the grading used in the lessons. The narrator is the one in that numbered hadith. Companions known to have narrated the same hadith are never offered as a wrong choice |
| Games: history | Al-Tabari, al-Baladhuri's *Futuh al-Buldan*, Ibn Kathir's *al-Bidayah wa al-Nihayah*, al-Suyuti's *Tarikh al-Khulafa'*, Ibn Taghribirdi's *al-Nujum al-Zahirah*, Sibt ibn al-Jawzi's *Mir'at al-Zaman*, Abu al-Fida, Ibn al-Wardi, Ibn Khaldun, Ibn Qutaybah's *al-Ma'arif*, Ibn al-Nadim's *al-Fihrist*, and Will Durant's *The Story of Civilization* for one question. Volume and page are shown under each answer. The telling is in our own words |
| Recitation | Mahmoud Khalil al-Husary, streamed from islamic.network |
| Prayer times | [adhan](https://github.com/batoulapps/adhan-js), Umm al-Qura method for Saudi cities |

### Left out on purpose

- Ayat al-Kursi after every prayer ("nothing keeps him from Paradise but death"): scholars differ on it. Ibn al-Qayyim reports both views in *Zad al-Ma'ad* 1/350.
- "Allahumma ajirni min al-nar" seven times: the edition of *Zad al-Ma'ad* notes al-Albani graded it weak.
- The tahlil ten times after Fajr (al-Tirmidhi 3474): al-Tirmidhi graded it hasan sahih gharib, the edition's note says weak.
- "Allahumma ij'alni min al-tawwabin" after wudu (al-Tirmidhi 55): the edition's note says the addition is not established.
- The debt du'a "Allahumma ikfini bi-halalika" (al-Tirmidhi 3563): al-Tirmidhi graded it hasan gharib, the edition's note says its chain is weak.
- The market du'a, "Allahumma inni asbahtu ushhiduka", "Allahumma ma asbaha bi" and "hasbiya Allah" seven times: disputed, or not raised to the Prophet ﷺ.

- Duas: "inni 'abduka ibnu 'abdika" (Ahmad 3712): the edition of the *Musnad* calls its chain weak, following al-Daraqutni, while Ibn Hajar and al-Albani accepted it. "Allahumma hasibni hisaban yasira" (Ahmad 24215): the note says the wording is isolated. "Allahumma urzuqni hubbaka" (al-Tirmidhi 3491): the note says weak. Al-Qahtani's nos. 74, 81, 87, 88, 90, 97, 116 to 118, 121, 126, 129 and 132 rest on sources that were not read here or have a disputed grade.
- Al-Qahtani's nos. 50, 51 and 53, which he worded from ayat, nos. 72, 95 and 124, which were not checked to the same level, and no. 112, whose sounder wording from the *Musnad* is used instead.
- Quranic duas that ask for a child (3:38, 21:89, 37:100) and the one for Makkah (14:35), as not fitting this age or place.

- Daily fiqh: marriage, because of the age, and music, whose ruling and wording are left to the scholar.
- Lessons: capital and court rulings, the "by the right of those who ask You" dua on the way to the mosque, slavery rules, and the details of menstruation counts. They are in the books but do not belong in a self-study lesson for this age.

- Mushaf: the heavy ra (tafkhim) is not coloured. Quran.com does not mark it, and the one open data set that does is missing about a thousand places. The words of the app Surah (Tafsir Center and al-Borhan) were not copied: all rights reserved.

### For the scholar to look at first

- **The tajweed colours and the wording of their key**: a qualified Quran teacher should check a sample of pages, and the eight short names. Quran.com colours both the noon and the letter after it in ikhfa, iqlab and idgham.

- **The lessons as a whole**: which passages of *Thalathat al-Usul* suit this age without a teacher. Four lessons (allegiance, worship given to others, hijrah, taghut) carry a "read this with a teacher" note in our words.
- **Hadiths 8 and 14 of the Forty** (fighting, and the three cases): each carries a note in our words that these belong to the ruler and the courts, never to individuals.
- **Hadiths 30 and 41 of the Forty**: shown with a note that Ibn Rajab disputes their chains.
- Daily fiqh, statements in our own words without a page: loot boxes as a form of gambling, asking parents before a large sale, meat sold by Muslims, handing lost things to an office, women visiting graves, and reciting during menstruation.
- **The games as a whole**: whether points and a timer suit the stories of the prophets, and points (with no timer) the question of who narrated a hadith. The wrong choices in the questions are ours.
- **Who am I?**: the choice of the hundred. The prophets are left out, as they have their own journey, and so are philosophers whose beliefs scholars dispute, such as Ibn Sina and al-Farabi. The wars between the companions are not told. Some details are historians' reports, such as Safiyyah and the spy, the four sons of al-Khansa and the Prophet's ﷺ words about Umm Umarah.
- **The history journey**: these are reports of historians, not graded hadiths. Our own wording without a page: the years in the common calendar, that Constantinople was besieged before it was opened, that the word *algorithm* comes from al-Khwarizmi's name, and the age of Muhammad al-Fatih.
- "Du'a is the core of worship" is kept because it is in the text, with a note that al-Tirmidhi 3371 is graded weak.
- Places where the lessons show two views: bismillah in wudu, the number of pillars of prayer, where the hands rest, tarawih, worn gold, debts and zakah, cupping, forgetting in ihram, the mahram, and the pillars of hajj and umrah.
- Statements in our own words without a page: banknotes standing in the place of gold and silver, eighty kilometres for sixteen farsakhs, making the intention on a plane, and pointing to the Black Stone when it is crowded.
- The calculator's choices: the lower of the two nisabs for money and goods, each metal by its own weight when there is no money, and debts taken off by default.
- In *Sharh Thalathat al-Usul* a doubled word (p. 27) and one misspelling (p. 99) were corrected, and in *Thalathat al-Usul* the spelling of three words.

- "I seek refuge in Allah from exhausting trials" (al-Bukhari 6616) is said in the first person here; the hadith gives it as a command.
- Al-Tirmidhi 3500: the note says the report is weak but the dua itself is hasan. Al-Tirmidhi 3235 is from the long hadith of the vision, whose chains scholars discussed.
- The grades for al-Nasa'i are al-Albani's, from *Sahih Sunan al-Nasa'i*.
- The grades outside Bukhari and Muslim, which are quoted, not judged by us. For the du'a of Arafah and the one after food and milk, the note says the chain is weak and the text is hasan through other reports.
- The morning form of Muslim 2723. The report gives the evening wording and says he said the same in the morning, so the morning form is built from it.
- Al-Bukhari 1162 (istikhara) and 6365: a narrator's "or he said" and a narrator's aside are left out of the text.
- "Allahumma a'inni" is placed after the salam. Scholars differ on whether "the end of the prayer" is before or after it.
- The order of the full sets, which is ours, except that "aslamtu" stays last before sleep.

See [NOTICE.md](NOTICE.md) for licences.

## Open before a public release

1. Review by a qualified scholar, including the games.
2. A licence for the recitation if the app ever charges money.
3. The edition number for al-Tafsir al-Muyassar, which QuranEnc's list leaves blank.
4. Reminders at prayer time. These need the store version of the app.
5. Review of the word meanings by a scholar. Al-Raghib and Ibn al-Jawzi sometimes explain Allah's attributes by interpretation (ta'wil), so the app leaves the old books out wherever a word speaks of Allah, His names or His attributes: 4,594 words in 2,206 ayat, listed in `docs/hidden-meanings.json`. Only al-Tafsir al-Muyassar shows there. A rule by roots made that list, so a scholar should check it.
   Before any paid version: the root data is under the GPL, and its publisher bars commercial use on its site. Get permission, or link the words another way.
6. A check of the tajweed colours and their key by a qualified Quran teacher.
