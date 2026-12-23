import { randomUUID } from 'node:crypto';
import { Injectable } from '@nestjs/common';
import { Prisma } from '../../generated/prisma/client.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import type { CatalogueImportReport, CatalogueImportRow } from './dataset-importer.js';
import { type ProductToSave, saveProducts } from './save-products.js';
import { searchKey } from './search-key.js';

const SHOWN = 200;
const withIngredients = { ingredients: { include: { activeIngredient: true } } } as const;
type Existing = Prisma.ProductGetPayload<{ include: typeof withIngredients }>;

export type ImportProblem = 'NO_NAME' | 'REPEATED' | 'NAME_NOT_UNIQUE' | 'BAD_BARCODE' | 'BARCODE_TAKEN' | 'INCOMPLETE';

export interface ImportResult {
  id: string;
  totalRows: number;
  created: number;
  updated: number;
  unchanged: number;
  skipped: number;
  flagged: number;
  /** The first rows that need a look. INCOMPLETE rows were saved, the others were not. */
  problems: { rowNumber: number; name: string; problem: ImportProblem }[];
}

/**
 * IndexBuilder from PM2 S4: saves an imported file and the search text of each medicine.
 * A medicine is known by its name. An empty cell never clears a saved value, and nothing is deleted,
 * so the same file can be loaded again.
 */
@Injectable()
export class IndexBuilder {
  constructor(private readonly db: PrismaService) {}

  save(report: CatalogueImportReport, fileName: string, adminId: string): Promise<ImportResult> {
    return this.db.$transaction(
      async (tx) => {
        await tx.$queryRaw`SELECT pg_advisory_xact_lock(hashtext('catalogue-import'))::text`; // one import at a time
        const { byKey, ownerOfBarcode } = await this.known(tx, report.rows);

        const problems: ImportResult['problems'] = [];
        const toSave: ProductToSave[] = [];
        const changes: Prisma.CatalogueChangeCreateManyInput[] = [];
        const relink: string[] = [];
        const seen = new Set<string>();
        const count = { created: 0, updated: 0, unchanged: 0, skipped: 0, flagged: 0 };

        for (const row of report.rows) {
          const key = searchKey(row.name);
          const matches = byKey.get(key) ?? [];
          const problem = this.problem(row, key, matches, seen, ownerOfBarcode);
          if (problem) {
            count.skipped++;
            problems.push({ rowNumber: row.rowNumber, name: row.name, problem });
            continue;
          }
          seen.add(key);

          const old = matches.at(0);
          const next = this.merge(row, old);
          if (row.barcode) ownerOfBarcode.set(row.barcode, next.id);
          if (next.strength === null || next.form === 'OTHER') {
            count.flagged++;
            problems.push({ rowNumber: row.rowNumber, name: row.name, problem: 'INCOMPLETE' });
          }

          const before = old && this.facts(old);
          const { before: was, after } = this.difference(before, next);
          if (!Object.keys(after).length) {
            count.unchanged++;
            continue;
          }
          count[old ? 'updated' : 'created']++;
          toSave.push(next);
          if (old && 'ingredients' in after) relink.push(old.id);
          changes.push({ productId: next.id, adminId, action: old ? 'IMPORT_UPDATED' : 'IMPORTED', before: old ? was : undefined, after });
        }

        if (relink.length) await tx.productIngredient.deleteMany({ where: { productId: { in: relink } } });
        await saveProducts(tx, toSave);
        await tx.catalogueChange.createMany({ data: changes });
        const { id } = await tx.importRun.create({ data: { fileName, adminId, totalRows: report.totalRows, ...count }, select: { id: true } });
        return { id, totalRows: report.totalRows, ...count, problems: problems.slice(0, SHOWN) };
      },
      { timeout: 60_000, maxWait: 10_000 },
    );
  }

  private async known(tx: Prisma.TransactionClient, rows: CatalogueImportRow[]) {
    const barcodes = rows.flatMap((r) => r.barcode ?? []);
    const [named, scanned] = await Promise.all([
      tx.product.findMany({ where: { normalizedName: { in: rows.map((r) => searchKey(r.name)) } }, include: withIngredients }),
      tx.product.findMany({ where: { barcode: { in: barcodes } }, select: { id: true, barcode: true } }),
    ]);
    const byKey = new Map<string, Existing[]>();
    for (const p of named) byKey.set(p.normalizedName, [...(byKey.get(p.normalizedName) ?? []), p]);
    return { byKey, ownerOfBarcode: new Map(scanned.map((p) => [p.barcode!, p.id])) };
  }

  private problem(row: CatalogueImportRow, key: string, matches: Existing[], seen: Set<string>, ownerOfBarcode: Map<string, string>): ImportProblem | null {
    if (!key) return 'NO_NAME';
    if (seen.has(key)) return 'REPEATED';
    if (matches.length > 1) return 'NAME_NOT_UNIQUE';
    if (!row.barcode) return null;
    if (!/^\d{8,14}$/.test(row.barcode)) return 'BAD_BARCODE'; // for example 6.22E+12, which Excel makes of a long number
    const owner = ownerOfBarcode.get(row.barcode);
    return owner && owner !== matches.at(0)?.id ? 'BARCODE_TAKEN' : null;
  }

  /** What the file says, on top of what is saved. The strength, form and pack size only fill gaps. */
  private merge(row: CatalogueImportRow, old: Existing | undefined): ProductToSave {
    const saved = old && this.facts(old);
    const parsed = row.parsedData;
    return {
      id: saved?.id ?? `csv-${randomUUID()}`,
      name: saved?.name ?? row.name,
      nameAr: row.tradeNameAr ?? saved?.nameAr ?? null,
      strength: saved?.strength ?? parsed?.strength ?? null,
      form: (saved && saved.form !== 'OTHER' ? saved.form : parsed?.form) ?? 'OTHER',
      packSize: saved?.packSize ?? parsed?.packSize ?? null,
      price: row.price ?? saved?.price ?? null,
      barcode: row.barcode ?? saved?.barcode ?? null,
      manufacturer: row.manufacturer ?? saved?.manufacturer ?? null,
      ingredients: row.activeIngredients.length ? row.activeIngredients : (saved?.ingredients ?? []),
      requiresPrescription: row.requiresPrescription ?? saved?.requiresPrescription ?? null,
    };
  }

  private facts(p: Existing) {
    return {
      id: p.id,
      name: p.tradeName,
      nameAr: p.tradeNameAr,
      strength: p.strength,
      form: p.form as string,
      packSize: p.packSize,
      price: p.price === null ? null : Number(p.price),
      barcode: p.barcode,
      manufacturer: p.manufacturer,
      ingredients: p.ingredients.map((i) => i.activeIngredient.name),
      requiresPrescription: p.requiresPrescription,
    };
  }

  /** Only the fields that change, for the audit trail. */
  private difference(before: ReturnType<IndexBuilder['facts']> | undefined, next: ProductToSave) {
    const plain = (v: unknown) =>
      Array.isArray(v) ? [...new Set(v.map((x) => searchKey(String(x))))].sort((a, b) => a.localeCompare(b)).join(';') : (v ?? null);
    const changed = Object.entries(next).filter(([field, value]) =>
      field !== 'id' && plain(value) !== plain(before?.[field as keyof typeof before]) && (before !== undefined || value !== null));
    return {
      before: Object.fromEntries(changed.map(([field]) => [field, before?.[field as keyof typeof before] ?? null])),
      after: Object.fromEntries(changed) as Record<string, string | number | boolean | string[] | null>,
    };
  }
}
