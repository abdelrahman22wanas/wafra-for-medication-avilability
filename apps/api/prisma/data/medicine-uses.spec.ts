import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { isMedicineUse, MEDICINE_USES } from '@wafra/shared';
import type { MedicineRow } from './medicine-row.js';
import { usesOfAll, usesOfClass } from './medicine-uses.js';

const row = (name_en: string, scientific: string | null, drug_class: string | null = null) => ({ name_en, scientific, drug_class });
const usesOf = (...r: Parameters<typeof row>) => usesOfAll([row(...r)])[0];
const file = (path: string) => readFileSync(new URL(path, import.meta.url));

describe('what a medicine is used for', () => {
  it('reads the class of the source, and leaves an unknown class empty', () => {
    expect(usesOfClass('Proton Pump Inhibitor')).toEqual(['STOMACH_ACID']);
    expect(usesOfClass('no such class')).toEqual([]);
    expect(usesOfClass(null)).toEqual([]);
  });

  it('looks at the dose, the form and the ingredient before the class', () => {
    expect(usesOf('Jusprin 75 mg 30 Tab', 'acetylsalicylic acid', 'nsaid')).toEqual(['BLOOD_CLOTS']);
    expect(usesOf('Eylea 40mg/ml vial', 'aflibercept', 'antineoplastic')).toEqual(['RETINA']);
    expect(usesOf('Tarolimus 0.1% oint', 'tacrolimus', 'immunosuppressant')).toEqual(['ECZEMA']);
    expect(usesOf('Prograf 1 mg caps', 'tacrolimus', 'immunosuppressant')).toEqual(['IMMUNE_SUPPRESSION']);
  });

  it('takes the use of products with the same ingredients only when they agree', () => {
    const none = row('Unknown 5 mg', 'aaa + bbb');
    const acid = row('One', 'bbb+aaa', 'antacid');
    expect(usesOfAll([none, acid, acid])[0]).toEqual(['STOMACH_ACID']);
    expect(usesOfAll([none, acid])[0]).toEqual([]);
    expect(usesOfAll([none, acid, row('Two', 'aaa+bbb', 'vaccine')])[0]).toEqual([]);
  });

  it('does not guess from a name that says nothing', () => {
    expect(usesOf('Kliedoflash 30 tabs', null)).toEqual([]);
    expect(usesOf('Orazed mouth wash 120 ml', null)).toEqual(['MOUTH_CARE']);
  });

  it('gives most of the data file a use, with known codes only', () => {
    const rows = JSON.parse(gunzipSync(file('./medicines.json.gz')).toString()) as MedicineRow[];
    const uses = rows.map((r) => r[10]);
    expect(uses.flat().every(isMedicineUse)).toBe(true);
    expect(uses.every((u) => new Set(u).size === u.length)).toBe(true);
    expect(uses.filter((u) => u.length).length).toBeGreaterThan(27_000);
  });

  it.each(['en', 'ar'])('has a text for every use in %s', (language) => {
    const texts = JSON.parse(file(`../../../web/messages/${language}.json`).toString()).medicine.uses as Record<string, string>;
    expect(Object.keys(texts).sort()).toEqual([...MEDICINE_USES].sort());
    expect(Object.values(texts).every((t) => t.trim())).toBe(true);
  });
});
