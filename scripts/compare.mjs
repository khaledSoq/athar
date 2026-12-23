// Two ways to compare Quran texts that were encoded for different fonts.

// Letters only: drops vowel signs, pause marks and spelling variants of the
// same letter, so texts encoded for different fonts can be compared.
export const skeleton = (s) =>
  s.normalize('NFC')
    .replace(/[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u08D3-\u08FF\u0640\u200c-\u200f\ufeff\u00a0]/g, '')
    .replace(/[\u0622\u0623\u0625\u0671]/g, '\u0627').replace(/[\u0649\u06cc]/g, '\u064a')
    .replace(/[\u0621\u0654\u0655]/g, '').replace(/\u0624/g, '\u0648').replace(/\u0626/g, '\u064a')
    .replace(/\s+/g, '')

// Vowel signs too. The two encodings write sukun and the "open" tanween with
// different code points; these are mapped to one form before comparing.
// QuranEnc uses U+0652 for the "silent letter" circle, so it is dropped there.
export const vowelled = (s, kfgqpc) =>
  (kfgqpc ? s.replace(/\u0652/g, '') : s)
    // hamza + fatha + alif is also written as one alif with hamza and madda
    .replace(/\u0640[\u064e\u0654]{2}\u0627/g, '\u0627')
    .normalize('NFC')
    // hamza above or below a line comes out here, so it cannot sit between a tanween and its small meem
    .replace(/[\u0654\u0655]/g, '')
    // same sign order around shadda
    .replace(/([\u064b-\u0650\u0652\u0656\u0657\u065e\u06e1])\u0651/g, '\u0651$1')
    .replace(/\u06e1/g, '\u0652').replace(/\u0657/g, '\u064b').replace(/\u0656/g, '\u064d').replace(/\u065e/g, '\u064c')
    .replace(/\u064b\u06e2/g, '\u064e').replace(/\u064c\u06e2/g, '\u064f').replace(/\u064d\u06ed/g, '\u0650')
    .replace(/\u0649\u0670/g, '\u0649').replace(/[\u0670\u0640\u0653\u06d6-\u06ed\u200c-\u200f\ufeff\u00a0]/g, '')
    .replace(/[\u0622\u0623\u0625\u0671]/g, '\u0627').replace(/[\u0649\u06cc]/g, '\u064a')
    .replace(/[\u0621\u0654\u0655]/g, '').replace(/\u0624/g, '\u0648').replace(/\u0626/g, '\u064a')
    .replace(/\s+/g, '')
