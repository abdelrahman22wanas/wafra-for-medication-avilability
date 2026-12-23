import { describe, expect, it } from 'vitest';
import { DatasetImporter } from './dataset-importer.js';

describe('DatasetImporter', () => {
  const read = (csv: string) => new DatasetImporter().importCsv(csv).rows[0];

  it('reads the names, ingredients, manufacturer and price', () => {
    expect(read('name,trade_name_ar,active_ingredients,manufacturer,price\nExample 500 mg 20 Tablets,مثال,Paracetamol;Caffeine,"Maker, Inc.",25.50')).toMatchObject({
      name: 'Example 500 mg 20 Tablets', tradeNameAr: 'مثال', activeIngredients: ['paracetamol', 'caffeine'], manufacturer: 'Maker, Inc.', price: 25.5, status: 'PARSED',
    });
  });

  it('accepts "company" as the column name, and leaves the manufacturer empty when there is none', () => {
    expect(read('name,company\nExample,Maker').manufacturer).toBe('Maker');
    expect(read('name\nExample').manufacturer).toBeNull();
  });
});
