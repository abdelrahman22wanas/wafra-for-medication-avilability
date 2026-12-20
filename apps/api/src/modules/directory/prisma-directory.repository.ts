import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PharmacyStatus } from '../../generated/prisma/enums.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import type { DirectoryRepository } from './directory.repository.js';

@Injectable()
export class PrismaDirectoryRepository implements DirectoryRepository {
  constructor(private readonly db: PrismaService) {}

  findAll(status?: string) {
    if (status && !Object.values(PharmacyStatus).includes(status as PharmacyStatus)) {
      throw new BadRequestException('Invalid pharmacy status');
    }

    return this.db.pharmacy.findMany({
      where: status ? { status: status as PharmacyStatus } : {},
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        name: true,
        licenseNumber: true,
        phone: true,
        address: true,
        district: true,
        latitude: true,
        longitude: true,
        status: true,
        createdAt: true,
        updatedAt: true,
      },
    });
  }

  async suspend(id: string) {
    const pharmacy = await this.db.pharmacy.findUnique({ where: { id } });
    if (!pharmacy) throw new NotFoundException('Pharmacy not found');
    if (pharmacy.status !== PharmacyStatus.APPROVED) {
      throw new ConflictException('Only approved pharmacies can be suspended');
    }

    return this.db.pharmacy.update({
      where: { id },
      data: { status: PharmacyStatus.SUSPENDED },
    });
  }

  async reactivate(id: string) {
    const pharmacy = await this.db.pharmacy.findUnique({ where: { id } });
    if (!pharmacy) throw new NotFoundException('Pharmacy not found');
    if (pharmacy.status !== PharmacyStatus.SUSPENDED) {
      throw new ConflictException('Only suspended pharmacies can be reactivated');
    }

    return this.db.pharmacy.update({
      where: { id },
      data: { status: PharmacyStatus.APPROVED },
    });
  }

  async update(id: string, data: Record<string, unknown>) {
    const allowedFields = ['name', 'phone', 'address', 'district', 'latitude', 'longitude'];
    const invalidFields = Object.keys(data).filter((key) => !allowedFields.includes(key));

    if (invalidFields.length) {
      throw new BadRequestException(`Fields cannot be updated: ${invalidFields.join(', ')}`);
    }

    const pharmacy = await this.db.pharmacy.findUnique({ where: { id } });
    if (!pharmacy) throw new NotFoundException('Pharmacy not found');

    return this.db.pharmacy.update({
      where: { id },
      data,
      select: {
        id: true,
        name: true,
        licenseNumber: true,
        phone: true,
        address: true,
        district: true,
        latitude: true,
        longitude: true,
        status: true,
        updatedAt: true,
      },
    });
  }
}
