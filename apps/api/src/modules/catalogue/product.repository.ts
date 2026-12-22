import { Injectable } from '@nestjs/common';
import { Prisma } from '../../generated/prisma/client.js';
import { PrismaService } from '../../prisma/prisma.service.js';

const withIngredients = { ingredients: { include: { activeIngredient: true } } } as const;
export type ProductWithIngredients = Prisma.ProductGetPayload<{ include: typeof withIngredients }>;

const escapeLike = (s: string) => s.replace(/[\\%_]/g, '\\$&');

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
}
