import { Injectable } from '@nestjs/common';
import { Prisma } from '../../generated/prisma/client.js';
import type { EquivalenceOverrideAction } from '../../generated/prisma/enums.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import { searchKey } from './search-key.js';

const withIngredients = { ingredients: { include: { activeIngredient: true } } } as const;
export type ProductWithIngredients = Prisma.ProductGetPayload<{ include: typeof withIngredients }>;

const escapeLike = (s: string) => s.replace(/[\\%_]/g, '\\$&');

export type Gap = 'price' | 'strength' | 'form' | 'ingredients' | 'prescription';
const NO_INGREDIENT = Prisma.sql`NOT EXISTS (SELECT 1 FROM "ProductIngredient" i WHERE i."productId" = p."id")`;
const GAPS: Record<Gap, Prisma.Sql> = {
  price: Prisma.sql`p."price" IS NULL`,
  strength: Prisma.sql`p."strength" IS NULL`,
  form: Prisma.sql`p."form" = 'OTHER'`,
  ingredients: NO_INGREDIENT,
  prescription: Prisma.sql`p."requiresPrescription" IS NULL`,
};
const PAGE = 25;

/** ProductRepository from PM2 S4: the only place that reads D3. */
@Injectable()
export class ProductRepository {
  constructor(private readonly db: PrismaService) {}

  find(id: string) {
    return this.db.product.findUnique({ where: { id }, include: withIngredients });
  }

  findByBarcode(barcode: string) {
    return this.db.product.findUnique({ where: { barcode }, include: withIngredients });
  }

  /** The products in the order of `ids`; unknown ids are left out. */
  async findMany(ids: string[]) {
    const rows = await this.db.product.findMany({ where: { id: { in: ids } }, include: withIngredients });
    const byId = new Map(rows.map((r) => [r.id, r]));
    return ids.flatMap((id) => byId.get(id) ?? []);
  }

  /** Every word must appear. Names that start with the search come first, matches by ingredient only last. */
  async search(key: string, limit: number, among?: string[]) {
    if (!key) return [];
    const words = key.split(' ').map((w) => `%${escapeLike(w)}%`);
    const q = escapeLike(key);
    const only = among ? Prisma.sql`AND "id" = ANY (${among}::text[])` : Prisma.empty;
    const rows = await this.db.$queryRaw<{ id: string }[]>`
      SELECT "id" FROM "Product"
      WHERE "searchText" LIKE ALL (${words}::text[]) ${only}
      ORDER BY CASE
          WHEN "normalizedName" LIKE ${`${q}%`} OR "normalizedNameAr" LIKE ${`${q}%`} THEN 0
          WHEN "normalizedName" LIKE ${`% ${q}%`} OR "normalizedNameAr" LIKE ${`% ${q}%`} THEN 1
          WHEN "normalizedName" LIKE ${`%${q}%`} OR "normalizedNameAr" LIKE ${`%${q}%`} THEN 2
          ELSE 3
        END, length("normalizedName"), "id"
      LIMIT ${limit}`;
    return this.findMany(rows.map((r) => r.id));
  }

  // ─── For admins (UC16) ─────────────────────────────────────────────────────

  async page(filter: { q?: string; missing?: Gap; page: number }) {
    const words = searchKey(filter.q ?? '').split(' ').filter(Boolean).map((w) => `%${escapeLike(w)}%`);
    const where = Prisma.join([
      Prisma.sql`TRUE`,
      ...(words.length ? [Prisma.sql`p."searchText" LIKE ALL (${words}::text[])`] : []),
      ...(filter.missing ? [GAPS[filter.missing]] : []),
    ], ' AND ');
    const [rows, [{ total }]] = await Promise.all([
      this.db.$queryRaw<{ id: string }[]>`
        SELECT p."id" FROM "Product" p WHERE ${where} ORDER BY p."normalizedName", p."id" LIMIT ${PAGE} OFFSET ${(filter.page - 1) * PAGE}`,
      this.db.$queryRaw<{ total: number }[]>`SELECT count(*)::int AS "total" FROM "Product" p WHERE ${where}`,
    ]);
    return { products: await this.findMany(rows.map((r) => r.id)), total, pages: Math.ceil(total / PAGE) };
  }

  async countGaps() {
    const [row] = await this.db.$queryRaw<(Record<Gap, number> & { total: number; complete: number })[]>`
      SELECT count(*)::int AS "total",
        count(*) FILTER (WHERE p."strength" IS NOT NULL AND p."form" <> 'OTHER' AND NOT ${NO_INGREDIENT})::int AS "complete",
        count(*) FILTER (WHERE ${GAPS.price})::int AS "price",
        count(*) FILTER (WHERE ${GAPS.strength})::int AS "strength",
        count(*) FILTER (WHERE ${GAPS.form})::int AS "form",
        count(*) FILTER (WHERE ${GAPS.ingredients})::int AS "ingredients",
        count(*) FILTER (WHERE ${GAPS.prescription})::int AS "prescription"
      FROM "Product" p`;
    return row;
  }

  /** The new value and its audit row are saved together. false when there is no such medicine. */
  setPrescription(id: string, requiresPrescription: boolean | null, adminId: string) {
    return this.db.$transaction(async (tx) => {
      const [old] = await tx.$queryRaw<{ requiresPrescription: boolean | null }[]>`SELECT "requiresPrescription" FROM "Product" WHERE "id" = ${id} FOR UPDATE`;
      if (!old) return false;
      if (old.requiresPrescription === requiresPrescription) return true;
      await tx.product.update({ where: { id }, data: { requiresPrescription } });
      await tx.catalogueChange.create({ data: { productId: id, adminId, action: 'PRESCRIPTION', before: { ...old }, after: { requiresPrescription } } });
      return true;
    });
  }

  listChanges(productId: string) {
    return this.db.catalogueChange.findMany({
      where: { productId },
      orderBy: { createdAt: 'desc' },
      take: 50,
      select: { id: true, action: true, before: true, after: true, createdAt: true, admin: { select: { name: true } } },
    });
  }

  listImports() {
    return this.db.importRun.findMany({ orderBy: { createdAt: 'desc' }, take: 10, include: { admin: { select: { name: true } } } });
  }

  /** Every other product with exactly these ingredients. */
  async withSameIngredients(productId: string, ingredientIds: string[]) {
    if (!ingredientIds.length) return [];
    const rows = await this.db.$queryRaw<{ id: string }[]>`
      SELECT i."productId" AS "id" FROM "ProductIngredient" i
      WHERE i."productId" IN (SELECT "productId" FROM "ProductIngredient" WHERE "activeIngredientId" = ${ingredientIds[0]}) AND i."productId" <> ${productId}
      GROUP BY i."productId"
      HAVING count(*) = ${ingredientIds.length} AND bool_and(i."activeIngredientId" = ANY (${ingredientIds}::text[]))`;
    return this.findMany(rows.map((r) => r.id));
  }

  overridesOf(productId: string) {
    return this.db.equivalenceOverride.findMany({ where: { OR: [{ productId }, { targetProductId: productId }] }, include: { admin: { select: { name: true } } } });
  }

  recentOverrides(take: number) {
    const product = { select: { id: true, tradeName: true, tradeNameAr: true } } as const;
    return this.db.equivalenceOverride.findMany({
      orderBy: { updatedAt: 'desc' },
      take,
      select: { id: true, action: true, reason: true, updatedAt: true, admin: { select: { name: true } }, product, targetProduct: product },
    });
  }

  async saveOverride(a: string, b: string, action: EquivalenceOverrideAction, reason: string | null, adminId: string) {
    const [productId, targetProductId] = a < b ? [a, b] : [b, a];
    const pair = { productId_targetProductId: { productId, targetProductId } };
    const log = (id: string, other: string) => ({ productId: id, adminId, action: action === 'CONFIRM' ? 'EQUIVALENCE_CONFIRMED' : 'EQUIVALENCE_EXCLUDED', after: { with: other, reason } });
    await this.db.$transaction([
      this.db.equivalenceOverride.upsert({ where: pair, create: { productId, targetProductId, action, reason, adminId }, update: { action, reason, adminId } }),
      this.db.catalogueChange.createMany({ data: [log(a, b), log(b, a)] }),
    ]);
  }
}
