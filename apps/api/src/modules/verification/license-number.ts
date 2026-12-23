import { z } from 'zod';

/**
 * Writes a license number one way, so it can be compared with the official list:
 * Arabic digits become 0-9, letters become capitals, and "0589" becomes "589".
 */
export function normalizeLicenseNumber(input: string): string {
  const text = input
    .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x0660))
    .trim()
    .toUpperCase();
  return /^\d+$/.test(text) ? text.replace(/^0+(?=\d)/, '') : text;
}

/** Official numbers are 1 to 3 digits long, so there is no longer minimum here. */
export const licenseNumberField = z
  .string()
  .transform(normalizeLicenseNumber)
  .pipe(z.string().regex(/^(?=.*[A-Z0-9])[A-Z0-9-]{1,30}$/, 'Letters, digits and dashes, up to 30 characters.'));
