import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { Prisma } from '../../generated/prisma/client.js';
import { PharmacyStatus } from '../../generated/prisma/enums.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import { searchKey } from '../catalogue/search-key.js';
import type { DirectoryRepository, ListedFilter, Move } from './directory.repository.js';

const PAGE = 24;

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
        owner: { select: { phone: true } },
        decisions: {
          orderBy: { createdAt: 'desc' },
          take: 1,
          select: { decision: true, reason: true, createdAt: true, admin: { select: { name: true } } },
        },
      },
    });
  }

  suspend(id: string, adminId: string, reason: string) {
    return this.move(id, { from: PharmacyStatus.APPROVED, to: PharmacyStatus.SUSPENDED }, adminId, reason, 'Only approved pharmacies can be suspended');
  }

  reactivate(id: string, adminId: string) {
    return this.move(id, { from: PharmacyStatus.SUSPENDED, to: PharmacyStatus.APPROVED }, adminId, null, 'Only suspended pharmacies can be reactivated');
  }

  /** Changes the status only while it is still `from`, and saves the decision with it (UC13). */
  private move(id: string, { from, to }: Move, adminId: string, reason: string | null, conflict: string) {
    return this.db.$transaction(async (tx) => {
      const { count } = await tx.pharmacy.updateMany({ where: { id, status: from }, data: { status: to } });
      if (!count) {
        if (!(await tx.pharmacy.count({ where: { id } }))) throw new NotFoundException('Pharmacy not found');
        throw new ConflictException({ code: 'WRONG_STATUS', message: conflict });
      }
      await tx.verificationDecision.create({ data: { pharmacyId: id, adminId, decision: to, reason } });
      return { id, status: to };
    });
  }

  async findListed({ q, area, page }: ListedFilter) {
    const where: Prisma.ListedPharmacyWhereInput = {
      ...(area && { area: area === 'NONE' ? null : area }),
      AND: searchKey(q ?? '').split(' ').filter(Boolean).map((word) => ({ searchText: { contains: word } })),
    };
    const [total, pharmacies] = await Promise.all([
      this.db.listedPharmacy.count({ where }),
      this.db.listedPharmacy.findMany({
        where,
        orderBy: [{ name: 'asc' }, { id: 'asc' }],
        skip: (page - 1) * PAGE,
        take: PAGE,
        select: { id: true, name: true, address: true, area: true, licenseNumber: true },
      }),
    ]);
    return { total, pages: Math.ceil(total / PAGE), pharmacies };
  }

  async countAreas() {
    const rows = await this.db.listedPharmacy.groupBy({ by: ['area'], _count: { _all: true } });
    return rows.map((r) => ({ area: r.area, count: r._count._all })).sort((a, b) => b.count - a.count);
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
