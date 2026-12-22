/**
 * Makes matrouh-pharmacies.json from the eg-pharmacies list (see README.md here).
 * Run from apps/api: pnpm exec tsx prisma/data/build-pharmacies.ts <path to pharmacies.json>
 */
import { readFileSync, writeFileSync } from 'node:fs';

interface Source { id: number; pharmacy_name: string; governorate: string; address: string; license_number: string }

const plain = (s: string) => s.replace(/[أإآ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/\s+/g, ' ');

// Names of roads and of other places that would point to the wrong town.
const ROADS = [
  /(?:طريق|شارع|ط|ش) ?(?:ال)?(?:اسكندريه|مطروح|سيوه|السلوم)[ -]*(?:ال)?(?:مطروح|اسكندريه|سيوه)(?: الساحلي| الدولي)?/g,
  /(?:شارع|ش|طريق) السلوم/g,
  /موقف براني و النجيله/g,
  /محافظه مطروح/g,
];

// The first match wins. An address that names none of these stays without an area: a street such as
// "شارع اسكندرية" is in more than one town.
const AREAS: [area: string, pattern: RegExp][] = [
  ['SIDI_ABDEL_RAHMAN', /سيدي ?عبد ?الر[حج]من/],
  ['EL_ALAMEIN', /العلمين|مارينا|الداون تاون|الدون تاون|الدوان تاون/],
  ['EL_HAMMAM', /الحمام|بنجر السكر/],
  ['EL_DABAA', /الضبعه|للضبعه/],
  ['MARSA_MATROUH', /مرسي مطروح/],
  ['SIWA', /سيوه/],
  ['RAS_EL_HEKMA', /راس الحكمه|فوكه/],
  ['SIDI_BARRANI', /براني/],
  ['EL_SALLOUM', /السلوم/],
  ['EL_NEGEILA', /النجيله/],
  ['SIDI_ABDEL_RAHMAN', /مراسي|هاسيندا/],
  ['MARSA_MATROUH', /مطروح|علم الروم|الكورنيش|زاهر جلال|الليدو/],
];

function area(address: string) {
  const text = ROADS.reduce((t, road) => t.replace(road, ' '), plain(address));
  return AREAS.find(([, pattern]) => pattern.test(text))?.[0] ?? null;
}

const tidy = (s: string) => s.replace(/\s+/g, ' ').replace(/[ .]+$/, '').trim();
const source = JSON.parse(readFileSync(process.argv[2], 'utf8')) as Source[];
const rows = source
  .filter((r) => plain(r.governorate).includes('مطروح'))
  .map((r) => [`egp-${r.id}`, tidy(r.pharmacy_name), tidy(r.address), area(r.address), r.license_number.trim()]);

writeFileSync(new URL('./matrouh-pharmacies.json', import.meta.url), `[\n${rows.map((r) => JSON.stringify(r)).join(',\n')}\n]\n`);
const count: Record<string, number> = {};
for (const r of rows) count[r[3] ?? 'not stated'] = (count[r[3] ?? 'not stated'] ?? 0) + 1;
console.log(rows.length, count);
