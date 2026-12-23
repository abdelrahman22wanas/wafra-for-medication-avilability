/**
 * Loads prisma/data/medicines.json.gz into D3. Safe to run again: it updates the medicines it knows and never
 * deletes one, and it leaves requiresPrescription alone, because a person sets that.
 * Run alone: pnpm --filter api db:medicines
 */
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import type { PrismaClient } from '../src/generated/prisma/client.js';
import { saveProducts } from '../src/modules/catalogue/save-products.js';
import type { MedicineRow } from './data/medicine-row.js';

export async function importMedicines(db: PrismaClient) {
  const file = readFileSync(new URL('./data/medicines.json.gz', import.meta.url));
  const rows = (JSON.parse(gunzipSync(file).toString('utf8')) as MedicineRow[]).map(
    ([id, name, nameAr, strength, form, packSize, price, barcode, ingredients, manufacturer, uses]) => ({ id, name, nameAr, strength, form, packSize, price, barcode, ingredients, manufacturer, uses }),
  );
  await db.$transaction((tx) => saveProducts(tx, rows), { timeout: 300_000 });
  return rows.length;
}
