import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service.js';
@Injectable()
export class SavedRepository {
  constructor(private readonly db: PrismaService) {}
  list(userId: string) {
    return Promise.all([
      this.db.savedMedicine.findMany({ where: { userId }, orderBy: { createdAt: 'desc' } }),
      this.db.savedPharmacy.findMany({ where: { userId }, include: { pharmacy: { select: { id: true, name: true, district: true, status: true } } }, orderBy: { createdAt: 'desc' } }),
    ]).then(([medicines, pharmacies]) => ({ medicines, pharmacies }));
  }
  saveMedicine(userId: string, productId: string) { return this.db.savedMedicine.upsert({ where: { userId_productId: { userId, productId } }, create: { userId, productId }, update: {} }); }
  removeMedicine(userId: string, productId: string) { return this.db.savedMedicine.deleteMany({ where: { userId, productId } }); }
  async savePharmacy(userId: string, pharmacyId: string) {
    const pharmacy = await this.db.pharmacy.findUnique({ where: { id: pharmacyId }, select: { status: true } });
    if (pharmacy?.status !== 'APPROVED') throw new NotFoundException({ code: 'NO_SUCH_PHARMACY', message: 'Pharmacy not found.' });
    return this.db.savedPharmacy.upsert({ where: { userId_pharmacyId: { userId, pharmacyId } }, create: { userId, pharmacyId }, update: {} });
  }
  removePharmacy(userId: string, pharmacyId: string) { return this.db.savedPharmacy.deleteMany({ where: { userId, pharmacyId } }); }
}
