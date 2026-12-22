import { ConflictException, Inject, Injectable } from '@nestjs/common';

/** Minimal shape of the Prisma delegates used here (D4 SearchDB). The real PrismaService satisfies it. */
export interface SearchDb {
  recentSearch: {
    upsert(args: any): Promise<any>;
    findMany(args: any): Promise<any[]>;
    deleteMany(args: any): Promise<any>;
  };
  barcodeLink: {
    findUnique(args: any): Promise<any>;
    create(args: any): Promise<any>;
  };
}
export const SEARCH_DB = 'SEARCH_DB';

@Injectable()
export class SearchRepository {
  constructor(@Inject(SEARCH_DB) private readonly prisma: SearchDb) {}

  async saveRecent(deviceId: string, query: string) {
    await this.prisma.recentSearch.upsert({
      where: { deviceId_query: { deviceId, query } },
      update: { createdAt: new Date() },
      create: { deviceId, query },
    });
    // keep only the latest 10 per device
    const old = await this.prisma.recentSearch.findMany({
      where: { deviceId },
      orderBy: { createdAt: 'desc' },
      skip: 10,
      select: { id: true },
    });
    if (old.length) {
      await this.prisma.recentSearch.deleteMany({ where: { id: { in: old.map((o) => o.id) } } });
    }
  }

  listRecent(deviceId: string, limit = 10) {
    return this.prisma.recentSearch.findMany({
      where: { deviceId },
      orderBy: { createdAt: 'desc' },
      take: limit,
      select: { id: true, query: true, createdAt: true },
    });
  }

  deleteRecent(deviceId: string, id?: string) {
    return this.prisma.recentSearch.deleteMany({ where: { deviceId, ...(id ? { id } : {}) } });
  }

  findBarcodeLink(barcode: string) {
    return this.prisma.barcodeLink.findUnique({ where: { barcode } });
  }

  async createBarcodeLink(barcode: string, productId: string, deviceId: string) {
    try {
      return await this.prisma.barcodeLink.create({ data: { barcode, productId, deviceId } });
    } catch (e) {
      // P2002: someone else linked the same barcode a moment earlier.
      if ((e as { code?: string }).code === 'P2002') {
        throw new ConflictException({ code: 'BARCODE_ALREADY_LINKED', message: 'This barcode is already linked to a medicine.' });
      }
      throw e;
    }
  }
}
