/**
 * Protect CSV exports from spreadsheet formula execution.
 * Prefix formula-leading characters before CSV quoting.
 */
export function escapeCsvCell(value: string): string {
  const safe = /^[=+\-@\t\r]/.test(value) ? `'${value}` : value;
  return '"' + safe.replaceAll('"', '""') + '"';
}

/** Whole CSV file: CRLF between rows, and a byte order mark so Excel reads Arabic text correctly. */
export function toCsv(rows: string[][]): string {
  return '\uFEFF' + rows.map((row) => row.map(escapeCsvCell).join(',')).join('\r\n');
}
