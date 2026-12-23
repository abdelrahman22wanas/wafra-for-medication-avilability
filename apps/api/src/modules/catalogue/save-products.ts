import type { Prisma } from '../../generated/prisma/client.js';
import { searchKey } from './search-key.js';

const BATCH = 2000;
const ingredientId = (key: string) => `ing-${key.replace(/ /g, '-')}`;

export interface ProductToSave {
  id: string;
  name: string;
  nameAr: string | null;
  strength: string | null;
  form: string;
  packSize: number | null;
  price: number | null;
  barcode: string | null;
  manufacturer: string | null;
  ingredients: string[];
  /** Missing leaves the saved ones alone. */
  uses?: string[];
  /** null leaves the saved value alone, because a person sets it. */
  requiresPrescription?: boolean | null;
}

/**
 * Creates or updates products by id, with their ingredients and the text that search uses.
 * IndexBuilder and prisma/import-medicines.ts both use it, so every product is indexed the same way.
 */
export async function saveProducts(tx: Prisma.TransactionClient, rows: ProductToSave[]) {
  const ingredients = new Map<string, string>();
  const products = rows.map(({ ingredients: names, ...p }) => {
    const links = new Set<string>();
    for (const n of names) {
      const key = searchKey(n);
      if (!key) continue;
      if (!ingredients.has(key)) ingredients.set(key, n);
      links.add(ingredientId(key));
    }
    const key = searchKey(p.name);
    const keyAr = p.nameAr && searchKey(p.nameAr);
    return { ...p, requiresPrescription: p.requiresPrescription ?? null, key, keyAr, text: [key, keyAr, ...names.map(searchKey)].filter(Boolean).join(' '), links: [...links] };
  });

  const known = [...ingredients].map(([key, name]) => ({ id: ingredientId(key), name, key }));
  for (let i = 0; i < known.length; i += BATCH) {
    await tx.$executeRaw`
      INSERT INTO "ActiveIngredient" ("id", "name", "normalizedName")
      SELECT "id", "name", "key" FROM jsonb_to_recordset(${JSON.stringify(known.slice(i, i + BATCH))}::jsonb) AS r("id" text, "name" text, "key" text)
      ON CONFLICT ("id") DO NOTHING`; // a file that writes "paracetamol" must not rename it on every medicine
  }
  for (let i = 0; i < products.length; i += BATCH) {
    const batch = JSON.stringify(products.slice(i, i + BATCH));
    await tx.$executeRaw`
      INSERT INTO "Product" ("id", "tradeName", "tradeNameAr", "normalizedName", "normalizedNameAr", "searchText", "strength", "form", "packSize", "price", "barcode", "manufacturer", "requiresPrescription")
      SELECT "id", "name", "nameAr", "key", "keyAr", "text", "strength", "form"::"MedicineForm", "packSize", "price", "barcode", "manufacturer", "requiresPrescription"
      FROM jsonb_to_recordset(${batch}::jsonb) AS r("id" text, "name" text, "nameAr" text, "key" text, "keyAr" text, "text" text, "strength" text, "form" text, "packSize" int, "price" numeric, "barcode" text, "manufacturer" text, "requiresPrescription" boolean)
      ON CONFLICT ("id") DO UPDATE SET
        "tradeName" = EXCLUDED."tradeName", "tradeNameAr" = EXCLUDED."tradeNameAr", "normalizedName" = EXCLUDED."normalizedName",
        "normalizedNameAr" = EXCLUDED."normalizedNameAr", "searchText" = EXCLUDED."searchText", "strength" = EXCLUDED."strength",
        "form" = EXCLUDED."form", "packSize" = EXCLUDED."packSize", "price" = EXCLUDED."price", "barcode" = EXCLUDED."barcode",
        "manufacturer" = EXCLUDED."manufacturer",
        "requiresPrescription" = COALESCE(EXCLUDED."requiresPrescription", "Product"."requiresPrescription"), "updatedAt" = now()`;
    await tx.$executeRaw`
      UPDATE "Product" p SET "uses" = r."uses"
      FROM jsonb_to_recordset(${batch}::jsonb) AS r("id" text, "uses" text[])
      WHERE p."id" = r."id" AND r."uses" IS NOT NULL AND p."uses" IS DISTINCT FROM r."uses"`;
    await tx.$executeRaw`
      INSERT INTO "ProductIngredient" ("productId", "activeIngredientId")
      SELECT r."id", l FROM jsonb_to_recordset(${batch}::jsonb) AS r("id" text, "links" jsonb), jsonb_array_elements_text(r."links") AS l
      ON CONFLICT DO NOTHING`;
  }
}
