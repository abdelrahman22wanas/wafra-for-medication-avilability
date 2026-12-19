import { describe, expect, it } from 'vitest';
import { escapeCsvCell } from './csv.js';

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
