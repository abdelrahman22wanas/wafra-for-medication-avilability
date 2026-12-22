import { Injectable } from '@nestjs/common';
import type { Prisma } from '../../generated/prisma/client.js';
import { PrismaService } from '../../prisma/prisma.service.js';

/** UserRepository from PM2 S1: the only place that reads or writes users and admins (D1). */
@Injectable()
export class UserRepository {
  constructor(private readonly db: PrismaService) {}

  findById(id: string) {
    return this.db.user.findUnique({ where: { id } });
  }

  findWithPharmacy(id: string) {
    return this.db.user.findUnique({
      where: { id },
      include: { pharmacy: { select: { id: true, name: true, status: true } } },
    });
  }

  upsertByPhone(phone: string) {
    return this.db.user.upsert({ where: { phone }, create: { phone }, update: { lastLoginAt: new Date() } });
  }

  update(id: string, data: Prisma.UserUpdateInput) {
    return this.db.user.update({ where: { id }, data });
  }

  /** Sessions and the pharmacy go with the user (cascade); sign-in codes are stored by phone, so they are deleted here. */
  async delete(id: string, phone: string) {
    await this.db.$transaction([
      this.db.otpCode.deleteMany({ where: { phone } }),
      this.db.user.delete({ where: { id } }),
    ]);
  }

  findAdminById(id: string) {
    return this.db.admin.findUnique({ where: { id } });
  }

  findAdminByEmail(email: string) {
    return this.db.admin.findUnique({ where: { email } });
  }
}
