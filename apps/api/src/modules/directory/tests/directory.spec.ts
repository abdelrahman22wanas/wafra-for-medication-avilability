import { beforeEach, describe, expect, it, vi } from 'vitest';
import { BadRequestException, ConflictException, NotFoundException } from '@nestjs/common';
import { PharmacyStatus } from '../../../generated/prisma/enums.js';
import { PrismaService } from '../../../prisma/prisma.service.js';
import { PrismaDirectoryRepository } from '../prisma-directory.repository.js';

describe('PrismaDirectoryRepository', () => {
  const db = {
    pharmacy: {
      findMany: vi.fn(),
      findUnique: vi.fn(),
      update: vi.fn(),
      updateMany: vi.fn(),
      count: vi.fn(),
    },
    verificationDecision: { create: vi.fn() },
    $transaction: vi.fn((run: (tx: unknown) => unknown) => run(db)),
  };

  const repository = new PrismaDirectoryRepository(
    db as unknown as PrismaService,
  );

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should list pharmacies', async () => {
    db.pharmacy.findMany.mockResolvedValue([]);

    await repository.findAll();

    expect(db.pharmacy.findMany).toHaveBeenCalledWith(
      expect.objectContaining({ where: {} }),
    );
  });

  it('should reject an invalid pharmacy status', async () => {
    expect(() => repository.findAll('INVALID')).toThrow(
      BadRequestException,
    );
    expect(db.pharmacy.findMany).not.toHaveBeenCalled();
  });

  it('should suspend an approved pharmacy and record who did it and why', async () => {
    db.pharmacy.updateMany.mockResolvedValue({ count: 1 });

    const result = await repository.suspend('pharmacy-1', 'admin-1', 'License expired');

    expect(result).toEqual({ id: 'pharmacy-1', status: PharmacyStatus.SUSPENDED });
    expect(db.pharmacy.updateMany).toHaveBeenCalledWith({
      where: { id: 'pharmacy-1', status: PharmacyStatus.APPROVED },
      data: { status: PharmacyStatus.SUSPENDED },
    });
    expect(db.verificationDecision.create).toHaveBeenCalledWith({
      data: { pharmacyId: 'pharmacy-1', adminId: 'admin-1', decision: PharmacyStatus.SUSPENDED, reason: 'License expired' },
    });
  });

  it('should reject suspending a pharmacy that is not approved', async () => {
    db.pharmacy.updateMany.mockResolvedValue({ count: 0 });
    db.pharmacy.count.mockResolvedValue(1);

    await expect(repository.suspend('pharmacy-1', 'admin-1', 'License expired')).rejects.toThrow(ConflictException);
    expect(db.verificationDecision.create).not.toHaveBeenCalled();
  });

  it('should throw when suspending a pharmacy that does not exist', async () => {
    db.pharmacy.updateMany.mockResolvedValue({ count: 0 });
    db.pharmacy.count.mockResolvedValue(0);

    await expect(repository.suspend('missing', 'admin-1', 'License expired')).rejects.toThrow(NotFoundException);
  });

  it('should reactivate a suspended pharmacy', async () => {
    db.pharmacy.updateMany.mockResolvedValue({ count: 1 });

    await repository.reactivate('pharmacy-1', 'admin-1');

    expect(db.pharmacy.updateMany).toHaveBeenCalledWith({
      where: { id: 'pharmacy-1', status: PharmacyStatus.SUSPENDED },
      data: { status: PharmacyStatus.APPROVED },
    });
  });

  it('should reject updating fields outside the allowed list', async () => {
    await expect(
      repository.update('pharmacy-1', { status: 'APPROVED' }),
    ).rejects.toThrow(BadRequestException);

    expect(db.pharmacy.findUnique).not.toHaveBeenCalled();
  });

  it('should throw when updating a pharmacy that does not exist', async () => {
    db.pharmacy.findUnique.mockResolvedValue(null);

    await expect(
      repository.update('missing', { name: 'New Name' }),
    ).rejects.toThrow(NotFoundException);
  });
});


describe('Directory update validation', () => {
  const db = {
    pharmacy: {
      findUnique: vi.fn(),
      update: vi.fn(),
    },
  };

  const repository = new PrismaDirectoryRepository(
    db as unknown as PrismaService,
  );

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it.each([
    { data: { name: ' ' } },
    { data: { phone: 123 } },
    { data: { address: '' } },
    { data: { latitude: 91 } },
    { data: { latitude: NaN } },
    { data: { longitude: 181 } },
    { data: { longitude: '30' } },
  ])('should reject invalid update data: $data', async ({ data }) => {
    await expect(
      repository.update('pharmacy-1', data),
    ).rejects.toThrow(BadRequestException);

    expect(db.pharmacy.findUnique).not.toHaveBeenCalled();
  });

  it('should trim valid text fields before saving', async () => {
    db.pharmacy.findUnique.mockResolvedValue({ id: 'pharmacy-1' });
    db.pharmacy.update.mockResolvedValue({ id: 'pharmacy-1' });

    await repository.update('pharmacy-1', {
      name: ' Test Pharmacy ',
      latitude: 30,
      longitude: 31,
    });

    expect(db.pharmacy.update).toHaveBeenCalledWith(
      expect.objectContaining({
        data: {
          name: 'Test Pharmacy',
          latitude: 30,
          longitude: 31,
        },
      }),
    );
  });
});
