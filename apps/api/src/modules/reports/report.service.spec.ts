import { HttpException } from '@nestjs/common';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { ReportRepository } from './report.repository.js';
import type { VerificationService } from '../verification/verification.service.js';
import { ExpiryScheduler, ReportRecorder } from './report.service.js';

const report = { stockRecordId: 's1', pharmacyId: 'ph1', productId: 'p1', deviceId: 'device-0123456789', reason: 'CLOSED' as const };

const submitWhenCreateFailsWith = async (code: string, approved = true) => {
  const repo = {
    findDuplicate: async () => null,
    create: async () => {
      throw Object.assign(new Error(code), { code });
    },
  } as unknown as ReportRepository;
  try {
    await new ReportRecorder(repo, { isApproved: async () => approved } as unknown as VerificationService).submit(report);
    return null;
  } catch (e) {
    return e instanceof HttpException ? e.getStatus() : 500;
  }
};

describe('ReportRecorder', () => {
  it('answers 409 when the same report is saved twice at the same time', async () => {
    expect(await submitWhenCreateFailsWith('P2002')).toBe(409);
  });
  it('answers 404 for a pharmacy that is not approved', async () => {
    expect(await submitWhenCreateFailsWith('not reached', false)).toBe(404);
  });
  it('answers 404 for a pharmacy that does not exist', async () => {
    expect(await submitWhenCreateFailsWith('P2003')).toBe(404);
  });
});

describe('ExpiryScheduler', () => {
  const HOUR = 60 * 60 * 1000;
  beforeEach(() => vi.useFakeTimers({ now: new Date('2026-12-22T12:00:00Z') }));
  afterEach(() => vi.useRealTimers());

  it('closes reports older than 48 hours every hour, keeps going after a failure, and stops with the app', async () => {
    const expire = vi.fn().mockRejectedValueOnce(new Error('database down')).mockResolvedValue({ count: 0 });
    const scheduler = new ExpiryScheduler({ expire } as unknown as ReportRepository);
    scheduler.onModuleInit();
    await vi.advanceTimersByTimeAsync(2 * HOUR);
    expect(expire).toHaveBeenCalledTimes(2);
    expect(expire).toHaveBeenLastCalledWith(new Date('2026-12-20T14:00:00Z'));
    scheduler.onModuleDestroy();
    await vi.advanceTimersByTimeAsync(3 * HOUR);
    expect(expire).toHaveBeenCalledTimes(2);
  });
});
