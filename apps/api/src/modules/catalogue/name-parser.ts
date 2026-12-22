import type { MedicineForm } from '../../generated/prisma/enums.js';

export interface ParsedMedicineName {
  originalName: string;
  normalizedName: string;
  /** Written as in the medicine list: "500 mg", "120 mg / 5 ml", "0.3%". null when the name has none or more than one. */
  strength: string | null;
  form: MedicineForm;
  packSize: number | null;
  parsed: boolean;
}

// "20tab" has no space, so a word boundary is not enough; "c.tabs" and "f.c.tab" have a dot before the word.
const word = (words: string) => new RegExp(`(?<![a-z])(?:${words})(?![a-z])`);

const FORMS: [RegExp, MedicineForm][] = [
  [word('susp|suspension'), 'SUSPENSION'],
  [word('spray'), 'SPRAY'],
  [word('inhaler'), 'INHALER'],
  [word('syr|syrup'), 'SYRUP'],
  [word('drops?'), 'DROPS'],
  [word('supp|suppository|suppositories'), 'SUPPOSITORY'],
  [word('sachets?|sach'), 'SACHET'],
  [word('oint|ointment'), 'OINTMENT'],
  [word('gel'), 'GEL'],
  [word('cream|cr'), 'CREAM'],
  [word('tablets?|tabs?'), 'TABLET'],
  [word('capsules?|caps?'), 'CAPSULE'],
  [word('injections?|inj|ampoules?|amps?|vials?'), 'INJECTION'],
];

const DOSE = /(\d+(?:\.\d+)?)\s*(mg|mcg|µg|μg|iu|%)(?:\s*\/\s*(\d+(?:\.\d+)?)?\s*(ml))?/g;
const GRAMS = /(\d+(?:\.\d+)?)\s*(?:gm|g)(?![a-z])/g;
const PACK = /(?<![\d.])(\d+)(?!\s*(?:mg|mcg|gm|g|iu|ml|%|[\d./]))\s*(?:(?:[a-z]+\.?|[a-z]\.)\s*){0,4}?(?:tab|cap|sach|supp|pieces?|pcs?|['’]s)/;
const COUNTED: MedicineForm[] = ['TABLET', 'CAPSULE', 'SACHET', 'SUPPOSITORY'];

/** NameParser from PM2 S4: reads the strength, the form and the pack size from a trade name. It never guesses. */
export class NameParser {
  parse(name: string): ParsedMedicineName {
    const normalizedName = name.trim().toLowerCase().replace(/\s+/g, ' ');
    const form = FORMS.find(([pattern]) => pattern.test(normalizedName))?.[1] ?? 'OTHER';
    const strength = this.strength(normalizedName, form);
    const pack = COUNTED.includes(form) ? PACK.exec(normalizedName) : null;
    return {
      originalName: name,
      normalizedName,
      strength,
      form,
      packSize: pack ? Number(pack[1]) : null,
      parsed: strength !== null && form !== 'OTHER',
    };
  }

  /** "5/160 mg" and "5mg/160mg" have two doses. Half a strength is worse than none. */
  private strength(name: string, form: MedicineForm): string | null {
    if (/\d\s*\/\s*\d/.test(name)) return null;
    const doses = [...name.matchAll(DOSE)];
    if (doses.length > 1) return null;
    if (doses.length === 1) {
      const [, amount, unit, volume, per] = doses[0];
      if (unit === '%') return `${amount}%`;
      const dose = `${amount} ${unit.replace(/[µμ]g/, 'mcg')}`;
      return per ? `${dose} / ${volume ? `${volume} ` : ''}ml` : dose;
    }
    // Grams are the weight of a tube, except for tablets, capsules and vials.
    if (!['TABLET', 'CAPSULE', 'INJECTION'].includes(form)) return null;
    const grams = [...name.matchAll(GRAMS)];
    return grams.length === 1 ? `${Math.round(Number(grams[0][1]) * 1000)} mg` : null;
  }
}
