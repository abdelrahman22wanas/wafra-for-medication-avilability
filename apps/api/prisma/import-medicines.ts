/**
 * Loads prisma/data/medicines.json.gz into D3. Safe to run again: it updates the medicines it knows and never
 * deletes one, and it leaves requiresPrescription alone, because a person sets that.
 * Run alone: pnpm --filter api db:medicines
 */
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import type { PrismaClient } from '../src/generated/prisma/client.js';
import { searchKey } from '../src/modules/catalogue/search-key.js';
import type { MedicineRow } from './data/medicine-row.js';

const BATCH = 2000;
const ingredientId = (key: string) => `ing-${key.replace(/ /g, '-')}`;

export async function importMedicines(db: PrismaClient) {
  const file = readFileSync(new URL('./data/medicines.json.gz', import.meta.url));
  const rows = JSON.parse(gunzipSync(file).toString('utf8')) as MedicineRow[];

  const ingredients = new Map<string, string>();
  const products = rows.map(([id, name, nameAr, strength, form, packSize, price, barcode, names]) => {
    const links = new Set<string>();
    for (const n of names) {
      const key = searchKey(n);
      if (!key) continue;
      if (!ingredients.has(key)) ingredients.set(key, n);
      links.add(ingredientId(key));
    }
    const key = searchKey(name);
    const keyAr = nameAr && searchKey(nameAr);
    return { id, name, nameAr, key, keyAr, text: [key, keyAr, ...names.map(searchKey)].filter(Boolean).join(' '), strength, form, packSize, price, barcode, links: [...links] };
  });

  const known = [...ingredients].map(([key, name]) => ({ id: ingredientId(key), name, key }));
  await db.$transaction(
    async (tx) => {
      for (let i = 0; i < known.length; i += BATCH) {
        await tx.$executeRaw`
          INSERT INTO "ActiveIngredient" ("id", "name", "normalizedName")
          SELECT "id", "name", "key" FROM jsonb_to_recordset(${JSON.stringify(known.slice(i, i + BATCH))}::jsonb) AS r("id" text, "name" text, "key" text)
          ON CONFLICT ("id") DO UPDATE SET "name" = EXCLUDED."name"`;
      }
      for (let i = 0; i < products.length; i += BATCH) {
        const batch = JSON.stringify(products.slice(i, i + BATCH));
        await tx.$executeRaw`
          INSERT INTO "Product" ("id", "tradeName", "tradeNameAr", "normalizedName", "normalizedNameAr", "searchText", "strength", "form", "packSize", "price", "barcode")
          SELECT "id", "name", "nameAr", "key", "keyAr", "text", "strength", "form"::"MedicineForm", "packSize", "price", "barcode"
          FROM jsonb_to_recordset(${batch}::jsonb) AS r("id" text, "name" text, "nameAr" text, "key" text, "keyAr" text, "text" text, "strength" text, "form" text, "packSize" int, "price" numeric, "barcode" text)
          ON CONFLICT ("id") DO UPDATE SET
            "tradeName" = EXCLUDED."tradeName", "tradeNameAr" = EXCLUDED."tradeNameAr", "normalizedName" = EXCLUDED."normalizedName",
            "normalizedNameAr" = EXCLUDED."normalizedNameAr", "searchText" = EXCLUDED."searchText", "strength" = EXCLUDED."strength",
            "form" = EXCLUDED."form", "packSize" = EXCLUDED."packSize", "price" = EXCLUDED."price", "barcode" = EXCLUDED."barcode", "updatedAt" = now()`;
        await tx.$executeRaw`
          INSERT INTO "ProductIngredient" ("productId", "activeIngredientId")
          SELECT r."id", l FROM jsonb_to_recordset(${batch}::jsonb) AS r("id" text, "links" jsonb), jsonb_array_elements_text(r."links") AS l
          ON CONFLICT DO NOTHING`;
      }
    },
    { timeout: 300_000 },
  );
  return products.length;
}
