export type MedicineForm =
  | 'TABLET'
  | 'CAPSULE'
  | 'SYRUP'
  | 'SUSPENSION'
  | 'INJECTION'
  | 'CREAM'
  | 'OINTMENT'
  | 'DROPS'
  | 'GEL'
  | 'SPRAY'
  | 'OTHER';

export interface ParsedMedicineName {
  originalName: string;
  normalizedName: string;
  strength: string | null;
  form: MedicineForm;
  packSize: number | null;
  parsed: boolean;
}

export class NameParser {
  parse(name: string): ParsedMedicineName {
    const normalizedName = name
      .trim()
      .toLowerCase()
      .replace(/\s+/g, ' ');

    const strengthMatch = normalizedName.match(
      /\b\d+(?:\.\d+)?\s*(?:mg|mcg|µg|g|ml|iu)\b/i,
    );

    const packMatch = normalizedName.match(
      /\b(\d+)\s*(?:tablets?|tabs?|capsules?|caps?|pieces?|pcs?)\b|\b(\d+)\s*['’]s\b/i,
    );

    const formPatterns: [RegExp, MedicineForm][] = [
      [/\btablets?\b|\btabs?\b/i, 'TABLET'],
      [/\bcapsules?\b|\bcaps?\b/i, 'CAPSULE'],
      [/\bsyrup\b/i, 'SYRUP'],
      [/\bsuspension\b/i, 'SUSPENSION'],
      [/\binjection\b|\bampoules?\b|\bvials?\b/i, 'INJECTION'],
      [/\bcream\b/i, 'CREAM'],
      [/\bointment\b/i, 'OINTMENT'],
      [/\bdrops?\b/i, 'DROPS'],
      [/\bgel\b/i, 'GEL'],
      [/\bspray\b/i, 'SPRAY'],
    ];

    const detectedForm = formPatterns.find(([pattern]) =>
      pattern.test(normalizedName),
    );

    const packSize = packMatch
      ? Number(packMatch[1] ?? packMatch[2])
      : null;

    const strength = strengthMatch
      ? strengthMatch[0].replace(/\s+/g, '')
      : null;

    return {
      originalName: name,
      normalizedName,
      strength,
      form: detectedForm?.[1] ?? 'OTHER',
      packSize,
      parsed: Boolean(strength && detectedForm),
    };
  }
}
