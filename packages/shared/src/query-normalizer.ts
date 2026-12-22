/**
 * QueryNormalizer (PM2 S5, function 5.2)
 * Shared with M3 (NameParser / IndexBuilder) so that the catalogue index
 * and the user's query are normalised by the exact same function.
 */
const DIACRITICS = /[\u064B-\u065F\u0670\u06D6-\u06ED]/g; // tashkeel + dagger alef
const TATWEEL = /\u0640/g;
const ARABIC_INDIC = '٠١٢٣٤٥٦٧٨٩';
const EXT_ARABIC_INDIC = '۰۱۲۳۴۵۶۷۸۹';

export function normalizeQuery(input: string): string {
  if (!input) return '';
  let s = input.normalize('NFKC').toLowerCase();
  s = s.replace(DIACRITICS, '').replace(TATWEEL, '');
  s = s.replace(/[\u0622\u0623\u0625\u0671]/g, '\u0627'); // آ أ إ ٱ -> ا
  s = s.replace(/\u0649/g, '\u064A'); // ى -> ي
  s = s.replace(/\u06CC/g, '\u064A'); // Persian ی -> ي
  s = s.replace(/[٠-٩]/g, (d) => String(ARABIC_INDIC.indexOf(d)));
  s = s.replace(/[۰-۹]/g, (d) => String(EXT_ARABIC_INDIC.indexOf(d)));
  s = s.replace(/[^\p{L}\p{N}\s.%/+-]/gu, ' '); // drop punctuation noise
  return s.replace(/\s+/g, ' ').trim();
}
