import { HttpException } from '@nestjs/common';
import { describe, expect, it } from 'vitest';
import type { ReportRepository } from './report.repository.js';
import { ReportRecorder } from './report.service.js';

const report = { stockRecordId: 's1', pharmacyId: 'ph1', productId: 'p1', deviceId: 'device-0123456789', reason: 'CLOSED' as const };

const submitWhenCreateFailsWith = async (code: string) => {
  const repo = {
    findDuplicate: async () => null,
    create: async () => {
      throw Object.assign(new Error(code), { code });
    },
  } as unknown as ReportRepository;
  try {
    await new ReportRecorder(repo).submit(report);
    return null;
  } catch (e) {
    return e instanceof HttpException ? e.getStatus() : 500;
  }
};

describe('ReportRecorder', () => {
  it('answers 409 when the same report is saved twice at the same time', async () => {
    expect(await submitWhenCreateFailsWith('P2002')).toBe(409);
  });
  it('answers 404 for a pharmacy that does not exist', async () => {
    expect(await submitWhenCreateFailsWith('P2003')).toBe(404);
  });
});
