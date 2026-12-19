/**
 * Protect CSV exports from spreadsheet formula execution.
 * Prefix formula-leading characters before CSV quoting.
 */
export function escapeCsvCell(value: string): string {
  const safe = /^[=+\-@\t\r]/.test(value) ? `'${value}` : value;
  return '"' + safe.replaceAll('"', '""') + '"';
}
