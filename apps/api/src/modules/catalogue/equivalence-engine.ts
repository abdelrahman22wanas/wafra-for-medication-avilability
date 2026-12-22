export interface MedicineRecord {
  id: string;
  name: string;
  strength: string | null;
  form: string;
  ingredientIds: string[];
}

/** Why two medicines with the same ingredients do not count as equivalent. */
export type Difference = 'NOT_COMPLETE' | 'STRENGTH' | 'FORM' | 'RELEASE' | 'PLACE';

const word = (words: string) => new RegExp(`(?<![a-z])(?:${words})(?![a-z])`);

// How the medicine is released. "Glucophage XR 500 mg" must never stand in for "Glucophage 500 mg".
const RELEASE: [string, RegExp][] = [
  ['extended', word('xr|er|xl|extended|prolonged|p\\.r')],
  ['sustained', word('sr|sustained|retard')],
  ['controlled', word('cr|controlled')],
  ['modified', word('mr|modified')],
  ['long', word('la|long acting|depot')],
  ['delayed', word('delayed|enteric|e\\.?c')],
  ['effervescent', word('eff|effervescent')],
  ['chewable', word('chew|chewable')],
  ['sublingual', word('sublingual')],
  ['dispersible', word('odt|orodispersible|dispersible')],
];

const PLACE: [string, RegExp][] = [
  ['eye', word('eye|ophth|ophthalmic')],
  ['ear', word('ear|otic')],
  ['nose', word('nasal|nose')],
  ['mouth', word('mouth|dental|oral|gargle')],
  ['vagina', word('vaginal|vag')],
  ['rectum', word('rectal')],
  ['scalp', word('scalp')],
];

const INJECTED: [string, RegExp][] = [
  ['vein', word('i\\.?v|infusion|inf')],
  ['muscle', word('i\\.?m')],
  ['skin', word('s\\.?c')],
];

const SWALLOWED = ['TABLET', 'CAPSULE', 'SYRUP', 'SUSPENSION', 'SACHET'];
const found = (name: string, list: [string, RegExp][]) => list.filter(([, pattern]) => pattern.test(name)).map(([key]) => key);
const same = (a: string[], b: string[]) => a.length === b.length && a.every((x) => b.includes(x));

/**
 * EquivalenceEngine from PM2 S4 (10.1, 10.2): the same set of active ingredients, strength and form.
 * The names must also agree on the release and the place of use, because the form alone does not show them.
 * When in doubt it says no; an admin can still confirm a pair.
 */
export class EquivalenceEngine {
  sameIngredients(a: MedicineRecord, b: MedicineRecord) {
    return a.ingredientIds.length > 0 && same(a.ingredientIds, b.ingredientIds);
  }

  /** null when they are equivalent. Call it for medicines with the same ingredients. */
  difference(a: MedicineRecord, b: MedicineRecord): Difference | null {
    if (a.form !== 'OTHER' && b.form !== 'OTHER' && a.form !== b.form) return 'FORM';
    if (a.strength !== null && b.strength !== null && a.strength !== b.strength) return 'STRENGTH';
    if (a.form === 'OTHER' || b.form === 'OTHER' || a.strength === null || b.strength === null) return 'NOT_COMPLETE';

    const [nameA, nameB] = [a.name.toLowerCase(), b.name.toLowerCase()];
    // "Cr." is short for cream, so it only means "controlled release" on something that is not a cream.
    if (a.form !== 'CREAM' && !same(found(nameA, RELEASE), found(nameB, RELEASE))) return 'RELEASE';

    const place = (name: string) => found(name, PLACE).filter((p) => p !== 'mouth' || !SWALLOWED.includes(a.form));
    if (!same(place(nameA), place(nameB))) return 'PLACE';
    if (a.form === 'INJECTION') {
      const [intoA, intoB] = [found(nameA, INJECTED), found(nameB, INJECTED)];
      if (intoA.length && intoB.length && !intoA.some((x) => intoB.includes(x))) return 'PLACE';
    }
    return null;
  }

  isEquivalent(a: MedicineRecord, b: MedicineRecord) {
    return a.id !== b.id && this.sameIngredients(a, b) && this.difference(a, b) === null;
  }
}
