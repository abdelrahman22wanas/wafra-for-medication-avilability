/**
 * Turns an Egyptian mobile number into E.164 (+20 1X XXXX XXXX), or null if it
 * is not one. Accepts 01012345678, +201012345678, 00201012345678, spaces and dashes,
 * and Arabic-Indic digits.
 */
export function normalizeEgyptPhone(input: string): string | null {
  const ascii = input.replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x0660));
  let digits = ascii.replace(/[\s\-()]/g, '');
  if (digits.startsWith('+')) digits = digits.slice(1);
  else if (digits.startsWith('00')) digits = digits.slice(2);
  else if (digits.startsWith('0')) digits = '2' + digits;
  return /^201[0125]\d{8}$/.test(digits) ? '+' + digits : null;
}

/** +201012345678 → +20 10 •••• 5678, for screens and logs. */
export function maskPhone(phone: string): string {
  return `${phone.slice(0, 3)} ${phone.slice(3, 5)} •••• ${phone.slice(-4)}`;
}
