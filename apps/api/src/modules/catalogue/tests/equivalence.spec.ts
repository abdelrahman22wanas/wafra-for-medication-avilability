import { describe, expect, it } from 'vitest';
import { DatasetImporter } from '../dataset-importer.js';
import { EquivalenceEngine, type MedicineRecord } from '../equivalence-engine.js';
import { NameParser } from '../name-parser.js';

const engine = new EquivalenceEngine();
let n = 0;
const medicine = (name: string, form = 'TABLET', strength: string | null = '500 mg', ingredientIds = ['x']): MedicineRecord => ({ id: String(++n), name, form, strength, ingredientIds });

describe('EquivalenceEngine', () => {
  it('accepts the same ingredients in any order, strength and form', () => {
    expect(engine.isEquivalent(medicine('Curam', 'TABLET', '625 mg', ['a', 'b']), medicine('Hibiotic', 'TABLET', '625 mg', ['b', 'a']))).toBe(true);
  });

  it('refuses one ingredient more, and medicines without ingredients', () => {
    expect(engine.isEquivalent(medicine('A', 'TABLET', '5 mg', ['a']), medicine('B', 'TABLET', '5 mg', ['a', 'b']))).toBe(false);
    expect(engine.isEquivalent(medicine('A', 'TABLET', '5 mg', []), medicine('B', 'TABLET', '5 mg', []))).toBe(false);
  });

  it.each([
    ['Glucophage 500 mg 50 F.C.tabs', 'Glucophage Xr 500 mg 30 Tabs', 'TABLET', 'RELEASE'],
    ['Aspirin 75 mg Tab', 'Aspirin 75 mg Enteric Coated Tab', 'TABLET', 'RELEASE'],
    ['Cidomycin 0.3% Oint. 15 gm', 'Optigent 0.3% Eye/ear Oint. 5 gm', 'OINTMENT', 'PLACE'],
    ['A 1 gm I.V. Vial', 'B 1 gm I.M. Vial', 'INJECTION', 'PLACE'],
    ['A 1 gm I.V./I.M. Vial', 'B 1 gm I.M. Vial', 'INJECTION', null],
    ['A 1 gm Vial', 'B 1 gm I.M. Vial', 'INJECTION', null],
    ['A 250mg/5ml Pd. for Oral Susp.', 'B 250mg/5ml Susp.', 'SUSPENSION', null],
    ['A 1% Cr. 15 gm', 'B 1% Cream 30 gm', 'CREAM', null],
  ])('compares "%s" with "%s"', (a, b, form, difference) => {
    expect(engine.difference(medicine(a, form), medicine(b, form))).toBe(difference);
    expect(engine.difference(medicine(b, form), medicine(a, form))).toBe(difference);
  });

  it('says why: strength, form, or something is missing', () => {
    expect(engine.difference(medicine('A'), medicine('B', 'TABLET', '250 mg'))).toBe('STRENGTH');
    expect(engine.difference(medicine('A'), medicine('B', 'CAPSULE'))).toBe('FORM');
    expect(engine.difference(medicine('A', 'TABLET', null), medicine('B', 'TABLET', null))).toBe('NOT_COMPLETE');
    expect(engine.difference(medicine('A', 'OTHER'), medicine('B', 'OTHER'))).toBe('NOT_COMPLETE');
  });
});

describe('NameParser with names from the real list', () => {
  const parser = new NameParser();
  it.each([
    ['Clavimox 625 mg 12 F.C.tabs', '625 mg', 'TABLET', 12],
    ['Ampiclox 500mg 12caps', '500 mg', 'CAPSULE', 12],
    ['Cataflam 25 mg 20 Sugar C.tabs', '25 mg', 'TABLET', 20],
    ['Augmentin 1.2g Vial for I.V. Inj./inf', '1200 mg', 'INJECTION', null],
    ['Augmentin 156 mg/5 ml Susp. 80 ml', '156 mg / 5 ml', 'SUSPENSION', null],
    ['Methergin 0.2mg/ml 5 Amp', '0.2 mg / ml', 'INJECTION', null],
    ['Cidomycin 0.3% Oint. 15 gm', '0.3%', 'OINTMENT', null],
    ['Exforge 10mg/160mg 14 F.C. Tab', null, 'TABLET', 14],
    ['Concor Plus 5/12.5mg 30 F.C. Tabs', null, 'TABLET', 30],
    ['Some Cream 30 gm', null, 'CREAM', null],
    ['Panadol 500mg Tablets', '500 mg', 'TABLET', null],
  ])('reads %s', (name, strength, form, packSize) => {
    expect(parser.parse(name)).toMatchObject({ strength, form, packSize });
  });
});

describe('DatasetImporter with awkward files', () => {
  it('keeps commas, quotes and line breaks inside quoted cells, and counts lines like a spreadsheet', () => {
    const { rows } = new DatasetImporter().importCsv('\uFEFFname,price\r\n"A ""5"" mg, 10 Tab\nsecond line",10\r\n\r\nB 5 mg Tab,20\r\n');
    expect(rows.map((r) => [r.rowNumber, r.name, r.price])).toEqual([[2, 'A "5" mg, 10 Tab\nsecond line', 10], [5, 'B 5 mg Tab', 20]]);
  });
  it('refuses a quote that never ends', () => {
    expect(() => new DatasetImporter().importCsv('name\n"A 5 mg Tab')).toThrow('never closed');
  });
});
