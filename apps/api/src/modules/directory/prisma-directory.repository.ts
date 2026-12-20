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
    const allowedFields = [
      'name',
      'phone',
      'address',
      'district',
      'latitude',
      'longitude',
    ];

    const invalidFields = Object.keys(data).filter(
      (key) => !allowedFields.includes(key),
    );

    if (invalidFields.length) {
      throw new BadRequestException(
        `Fields cannot be updated: ${invalidFields.join(', ')}`,
      );
    }

    const stringFields = ['name', 'phone', 'address', 'district'];

    for (const field of stringFields) {
      if (
        field in data &&
        (typeof data[field] !== 'string' || !(data[field] as string).trim())
      ) {
        throw new BadRequestException(`${field} must be a non-empty string`);
      }
    }

    if (
      'latitude' in data &&
      (typeof data.latitude !== 'number' ||
        !Number.isFinite(data.latitude) ||
        data.latitude < -90 ||
        data.latitude > 90)
    ) {
      throw new BadRequestException('latitude must be between -90 and 90');
    }

    if (
      'longitude' in data &&
      (typeof data.longitude !== 'number' ||
        !Number.isFinite(data.longitude) ||
        data.longitude < -180 ||
        data.longitude > 180)
    ) {
      throw new BadRequestException('longitude must be between -180 and 180');
    }

    const pharmacy = await this.db.pharmacy.findUnique({ where: { id } });
    if (!pharmacy) throw new NotFoundException('Pharmacy not found');

    const updateData = { ...data };

    for (const field of stringFields) {
      if (typeof updateData[field] === 'string') {
        updateData[field] = (updateData[field] as string).trim();
      }
    }

    return this.db.pharmacy.update({
      where: { id },
      data: updateData,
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
