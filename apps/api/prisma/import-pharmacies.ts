/**
 * Loads prisma/data/matrouh-pharmacies.json, the licensed pharmacies of Matrouh. Safe to run again:
 * the table always ends up equal to the file. It never touches pharmacies that registered on Wafra.
 * Run alone: pnpm --filter api db:pharmacies
 */
import { readFileSync } from 'node:fs';
import type { PrismaClient } from '../src/generated/prisma/client.js';
import { searchKey } from '../src/modules/catalogue/search-key.js';

type Row = [id: string, name: string, address: string, area: string | null, licenseNumber: string];

export async function importPharmacies(db: PrismaClient) {
  const rows = JSON.parse(readFileSync(new URL('./data/matrouh-pharmacies.json', import.meta.url), 'utf8')) as Row[];
  await db.$transaction([
    db.listedPharmacy.deleteMany(),
    db.listedPharmacy.createMany({
      data: rows.map(([id, name, address, area, licenseNumber]) => ({ id, name, address, area, licenseNumber, searchText: searchKey(`${name} ${address}`) })),
    }),
  ]);
  return rows.length;
}
