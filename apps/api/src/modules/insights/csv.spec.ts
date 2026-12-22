import { describe, expect, it } from 'vitest';
import { escapeCsvCell, toCsv } from './csv.js';

describe('escapeCsvCell', () => {
  it.each(['=1+1', '+SUM(A1:A2)', '-2+3', '@HYPERLINK("https://example.com")', '\t=1+1', '\r=1+1'])(
    'prefixes spreadsheet formula-leading input %j',
    (value) => {
      expect(escapeCsvCell(value)).toBe('"\'' + value.replaceAll('"', '""') + '"');
    },
  );

  it('quotes and escapes ordinary values without changing their content', () => {
    expect(escapeCsvCell('El "Shifa", district')).toBe('"El ""Shifa"", district"');
  });

  it('does not treat an internal formula marker as a formula', () => {
    expect(escapeCsvCell('District = North')).toBe('"District = North"');
  });
});

describe('toCsv', () => {
  it('starts with a byte order mark and puts real line breaks between rows', () => {
    const csv = toCsv([['reason', 'count'], ['CLOSED', '2']]);
    expect(csv.charCodeAt(0)).toBe(0xfeff);
    expect(csv.slice(1).split('\r\n')).toEqual(['"reason","count"', '"CLOSED","2"']);
    expect(csv).not.toContain('\\');
  });
});
