/**
 * Makes medicines.json.gz from Wafra's drugs_v1.db (the eg-drugs list, see README.md here).
 * Run from apps/api: pnpm exec tsx prisma/data/build-medicines.ts <path to drugs_v1.db>
 */
import { writeFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { gzipSync } from 'node:zlib';
import type { MedicineRow } from './medicine-row.js';
import { usesOfAll } from './medicine-uses.js';

interface Source {
  id: string; name_en: string; name_ar: string | null; strength: string | null; form: string | null; pack_size: number | null;
  price_egp: number | null; barcode: string | null; barcode_valid: number; ingredients: string;
  manufacturer: string | null; drug_class: string | null; scientific: string | null;
}

const db = new DatabaseSync(process.argv[2], { readOnly: true });
const source = db.prepare('SELECT * FROM drugs ORDER BY source_id').all() as unknown as Source[];

const UNITS = /^(mg|mcg|gm|g|ml|iu|miu|cm|mm|x|for|and|of|with|per|in)\b/;
const title = (s: string) =>
  s.trim().split(/\s+/)
    .map((w) => (UNITS.test(w) ? w : w.replace(/(?<![a-z])[a-z](?=\.)/g, (c) => c.toUpperCase()).replace(/^(\W*)([a-z])/, (_, a, c) => a + c.toUpperCase())))
    .join(' ');

/** The source keeps one dose of a name such as "250/25 mg". Half a strength is worse than none; the name still shows it. */
function strength(r: Source) {
  const doses = r.name_en.match(/\d\s*(?:mg|mcg|iu|%)/gi) ?? [];
  // Without a dose, a number is the bottle's volume or the tube's weight, except "1 gm" tablets and vials.
  const weighed = /\d\s*(?:gm|g)\b/i.test(r.name_en) && ['tablet', 'capsule', 'injection'].includes(r.form ?? '');
  if (!r.strength || (!doses.length && !weighed) || doses.length > 1 || /\d\s*\/\s*\d/.test(r.name_en)) return null;
  return r.strength.replace(/( \/ [\d.]+ ml) .*/, '$1').replace(/ %/, '%');
}

// The source also calls powders in tubes and tins "sachet".
const isSachet = (r: Source) => /\bsac/i.test(r.name_en);

function form(r: Source) {
  const n = r.name_en;
  if (/\bsusp/i.test(n)) return 'SUSPENSION';
  if (/\bspray\b/i.test(n)) return 'SPRAY';
  if (r.form === 'cream') return /\bgel\b/i.test(n) ? 'GEL' : /\bcr(eam)?\b/i.test(n) ? 'CREAM' : 'OTHER';
  if (r.form === 'syrup') return /\bsyr/i.test(n) ? 'SYRUP' : 'OTHER';
  if (r.form === 'sachet' && !isSachet(r)) return 'OTHER';
  return r.form?.toUpperCase() ?? 'OTHER';
}

const NO_COMPANY = new Set(['company', 'egypt', 'imported']);
/** "maker > agent in Egypt" becomes "Maker / Agent". Short names such as "gsk", and words such as "t3a", are written in capitals. */
function manufacturer(r: Source) {
  const names = (r.manufacturer ?? '').split('>').map((n) => n.trim()).filter((n) => n && !NO_COMPANY.has(n.toLowerCase()));
  const written = names.map((n) => (/^[a-z]{1,3}$/i.test(n) ? n.toUpperCase() : title(n).replace(/\b(?=\w*\d)(?=\w*[a-z])\w{2,3}\b/gi, (w) => w.toUpperCase())));
  return [...new Set(written)].join(' / ') || null;
}

// A barcode that several products share cannot tell which one was scanned.
const barcode = (r: Source) => (r.barcode_valid && r.barcode && /^\d{8,14}$/.test(r.barcode) ? r.barcode : null);
const sharing = new Map<string, number>();
for (const r of source) if (barcode(r)) sharing.set(barcode(r)!, (sharing.get(barcode(r)!) ?? 0) + 1);

const uses = usesOfAll(source);

const COUNTED = new Set(['tablet', 'capsule', 'sachet', 'suppository']); // the rest hold ml or grams there
const rows: MedicineRow[] = source.map((r, i) => [
  r.id,
  title(r.name_en),
  r.name_ar?.trim() || null,
  strength(r),
  form(r),
  COUNTED.has(r.form ?? '') && (r.form !== 'sachet' || isSachet(r)) ? r.pack_size : null,
  r.price_egp && r.price_egp > 0 ? r.price_egp : null,
  barcode(r) && sharing.get(barcode(r)!) === 1 ? barcode(r) : null,
  [...new Set((JSON.parse(r.ingredients) as { name: string }[]).map((i) => i.name.trim().toLowerCase()).filter(Boolean))],
  manufacturer(r),
  uses[i],
]);

const out = gzipSync(`[\n${rows.map((r) => JSON.stringify(r)).join(',\n')}\n]\n`, { level: 9 });
writeFileSync(new URL('./medicines.json.gz', import.meta.url), out);
const count = (i: number) => rows.filter((r) => r[i] !== null && r[i] !== 'OTHER' && String(r[i]) !== '').length;
console.log(`${rows.length} medicines, ${Math.round(out.length / 1024)} KB. Arabic ${count(2)}, strength ${count(3)}, form ${count(4)}, pack ${count(5)}, price ${count(6)}, barcode ${count(7)}, ingredients ${count(8)}, manufacturer ${count(9)}, uses ${count(10)}`);
