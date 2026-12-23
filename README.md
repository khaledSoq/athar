# أثر (Athar)

A phone app for Muslim teens (13 to 18) that ties short Quran memorization and daily adhkar to the five prayers. Arabic and English. Athar is a working name.

> **Test draft.** No scholar has reviewed the religious content yet. Do not share it as a finished product.

## What works now (Stage 1)

- **Today**: one task for the current prayer time. Learn at Fajr, next-word practice at Dhuhr and Asr, recital from memory at Maghrib, close the day at Isha. Sunnah rawatib beside it.
- **Open now**: the adhkar whose time is now, each with the reward reported for it and its source. Morning adhkar open at Fajr, evening adhkar at Asr, sleep adhkar at Isha. A closed set disappears without a "you missed it" message.
- **Adhkar**: 44 adhkar with a reported reward, by occasion, with a tap counter. Always open.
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
| Adhkar and rewards | Bukhari, Muslim, al-Tirmidhi and Abu Dawud. Each entry in `src/content/adhkar.json` has its hadith number, and the book and page id where it was read in the Dalail library |
| Morning and evening times | Ibn al-Qayyim, *al-Wabil al-Sayyib*, p. 239 |
| Rawatib | Ibn Qudamah, *'Umdat al-Fiqh*, p. 27 (Hanbali) |
| Recitation | Mahmoud Khalil al-Husary, streamed from islamic.network |
| Prayer times | [adhan](https://github.com/batoulapps/adhan-js), Umm al-Qura method for Saudi cities |

### Left out on purpose

- Ayat al-Kursi after every prayer ("nothing keeps him from Paradise but death"): scholars differ on it. Ibn al-Qayyim reports both views in *Zad al-Ma'ad* 1/350.
- "Allahumma ajirni min al-nar" seven times: the edition of *Zad al-Ma'ad* notes al-Albani graded it weak.
- The tahlil ten times after Fajr (al-Tirmidhi 3474): al-Tirmidhi graded it hasan sahih gharib, the edition's note says weak.
- Adhkar with no specific reward in the hadith are not in the list yet.

See [NOTICE.md](NOTICE.md) for licences.

## Open before a public release

1. Review by a qualified scholar, including the next-word game.
2. A licence for the recitation if the app ever charges money.
3. The edition number for al-Tafsir al-Muyassar, which QuranEnc's list leaves blank.
4. Reminders at prayer time. These need the store version of the app.
