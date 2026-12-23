# أثر (Athar)

A phone app for Muslim teens (13 to 18) that ties short Quran memorization and daily adhkar to the five prayers. Arabic and English. Athar is a working name.

> **Test draft.** No scholar has reviewed the religious content yet. Do not share it as a finished product.

## What works now (Stage 1)

- **Today**: one task for the current prayer time. Learn at Fajr, next-word practice at Dhuhr and Asr, recital from memory at Maghrib, close the day at Isha. Sunnah rawatib beside it.
- **Open now**: the adhkar whose time is now, each with the reward reported for it and its source. Morning adhkar open at Fajr, evening adhkar at Asr, sleep adhkar at Isha. A closed set disappears without a "you missed it" message.
- **Adhkar**: 159 entries in 11 occasions, with search and a tap counter. 55 have a reward reported in the hadith, and it is shown only on those. Always open.
- **Duas**: 48 from the Quran and 43 from the hadith in ten sections by need, with search, a private "My duas" list and a page on the manners and times of dua. No counter: these are for asking. Duas already in Adhkar are linked, not copied.
- **Short or full**: the morning, evening, sleep and after-prayer sets open as a short set, with the full set one tap away.
- **Garden**: every passage you learn is a palm. It grows with reviews at 1, 3, 7, 14, 21 and 30 days. Time away never makes it wilt.
- **Me**: active days out of the last 30, a private list of good deeds, language, city, sources, erase everything.
- Works offline after the first visit, except recitation audio.

Passages: al-Ikhlas, al-Falaq, an-Nas, al-Asr, al-Kawthar, an-Nasr, al-Masad, and ad-Duha in two parts.

## Privacy

No accounts, analytics or location. Everything stays in the browser's storage on the device. The page's security policy allows one outside host, for recitation audio, and only after the teen taps play.

## Run it

```
npm install
npm run dev      # local copy
npm test         # logic and content tests
npm run build    # type check and production build
npm run content  # fetch the Quran text again and compare the sources
```

`npm run content` stops if the letters differ between QuranEnc, AlQuran Cloud and Quran.com, or if the vowels differ between QuranEnc and Quran.com.

## Sources

| Content | Source |
|---|---|
| Quran text | King Fahd Glorious Quran Printing Complex, through QuranEnc.com |
| Arabic meaning | Al-Tafsir al-Muyassar, through QuranEnc.com |
| English meaning | Saheeh International, Noor International Center, v1.1.2, through QuranEnc.com |
| Reasons for revelation | Al-Wadi'i, *Al-Sahih al-Musnad min Asbab al-Nuzul*, pp. 233 and 238 |
| Adhkar after prayer | Sahih Muslim 591 and 597. English meanings are our own words |
| Adhkar and rewards | Bukhari, Muslim, al-Tirmidhi, Abu Dawud and Ibn Majah, and six entries quoted from *Hisn al-Muslim* with the grading it cites. *Hisn al-Muslim* was also the checklist of occasions. Each entry in `src/content/adhkar.json` has its hadith number, and the book and page id where it was read in the Dalail library |
| Quranic duas | Cut from the ayat by `scripts/quran-duas.mjs`, after the same three-source check as the passages. English is Saheeh International, quoted in part with its words unchanged and footnote numbers removed |
| Hadith duas and manners of dua | `src/content/duas.json`: Bukhari, Muslim, the four Sunan, Musnad Ahmad and *al-Adab al-Mufrad*, each with its number, grade and the page where it was read. Al-Qahtani's *al-Du'a min al-Kitab wa al-Sunnah* was the checklist only |
| Morning and evening times | Ibn al-Qayyim, *al-Wabil al-Sayyib*, p. 239 |
| Rawatib | Ibn Qudamah, *'Umdat al-Fiqh*, p. 27 (Hanbali) |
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

### For the scholar to look at first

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

1. Review by a qualified scholar, including the next-word game.
2. A licence for the recitation if the app ever charges money.
3. The edition number for al-Tafsir al-Muyassar, which QuranEnc's list leaves blank.
4. Reminders at prayer time. These need the store version of the app.
