import { describe, expect, it } from 'vitest';
import { NameParser } from '../name-parser.js';
import { DatasetImporter } from '../dataset-importer.js';

describe('NameParser', () => {
  const parser = new NameParser();

  it('should extract medicine strength and form', () => {
    const result = parser.parse('Panadol 500mg Tablets');

    expect(result.normalizedName).toBe('panadol 500mg tablets');
    expect(result.strength).toBe('500mg');
    expect(result.form).toBe('TABLET');
    expect(result.parsed).toBe(true);
  });

  it('should flag names with missing information', () => {
    const result = parser.parse('Panadol');

    expect(result.parsed).toBe(false);
    expect(result.strength).toBeNull();
    expect(result.form).toBe('OTHER');
  });
});

describe('DatasetImporter', () => {
  const importer = new DatasetImporter();

  it('should import valid medicine rows', () => {
    const csv = [
      'name,category',
      'Panadol 500mg Tablets,Analgesic',
      'Augmentin 625mg Tablets,Antibiotic',
      'Unknown Medicine,Other',
    ].join('\n');

    const report = importer.importCsv(csv);

    expect(report.totalRows).toBe(3);
    expect(report.parsedCount).toBe(2);
    expect(report.flaggedCount).toBe(1);
  });

  it('should reject CSV without a medicine name column', () => {
    expect(() => importer.importCsv('category,price\nOther,20'))
      .toThrow('CSV must contain a name');
  });
});

describe('DatasetImporter active ingredients', () => {
  const importer = new DatasetImporter();

  it('should extract and split active ingredients', () => {
    const csv = [
      'trade_name,active_ingredients',
      'Augmentin 625mg Tablets,"amoxicillin; clavulanic acid"',
    ].join('\n');

    const report = importer.importCsv(csv);

    expect(report.rows[0].activeIngredients).toEqual([
      'amoxicillin',
      'clavulanic acid',
    ]);
  });

  it('should return an empty ingredients list when the column is missing', () => {
    const report = importer.importCsv(
      'name,category\nPanadol 500mg Tablets,Analgesic',
    );

    expect(report.rows[0].activeIngredients).toEqual([]);
  });
});
