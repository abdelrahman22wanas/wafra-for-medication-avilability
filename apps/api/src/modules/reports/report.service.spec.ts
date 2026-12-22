import type { OpeningHoursService } from '../opening-hours/opening-hours.service.js';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { StockService } from '../stock/stock.service.js';
import { FlagManager } from './flag-manager.js';
import type { ReportRepository } from './report.repository.js';
import { ExpiryScheduler, ReportInbox, ReportRecorder } from './report.service.js';
import type { ReportValidator } from './report.validator.js';

describe('ReportRecorder', () => {
  it('answers 409 when the same report is saved twice at the same time', async () => {
    const create = async () => {
      throw Object.assign(new Error('unique'), { code: 'P2002' });
    };
    const recorder = new ReportRecorder(
      { create } as unknown as ReportRepository,
      { check: async () => ({ pharmacyId: 'ph1', productId: 'p1' }) } as unknown as ReportValidator,
    );
    await expect(recorder.submit({ stockRecordId: 's1', deviceId: 'device-0123456789', reason: 'CLOSED' })).rejects.toMatchObject({ status: 409 });
  });
});

describe('FlagManager', () => {
  it('counts only reports that are newer than the last confirmation', async () => {
    const at = (hour: number) => new Date(Date.UTC(2026, 11, 22, hour));
    const listActiveFor = async () => [
      { stockRecordId: 'a', createdAt: at(10) },
      { stockRecordId: 'a', createdAt: at(8) },
      { stockRecordId: 'b', createdAt: at(8) },
    ];
    const flags = await new FlagManager({ listActiveFor } as unknown as ReportRepository).forRecords(['a', 'b', 'c'].map((id) => ({ id, confirmedAt: at(9) })));
    expect(Object.fromEntries(flags)).toEqual({
      a: { needsCheck: true, reliability: 0.45 },
      b: { needsCheck: false, reliability: 0.5 },
      c: { needsCheck: false, reliability: 0.5 },
    });
  });
});

describe('ReportInbox.resolve', () => {
  const resolveWith = async (reason: string, status?: 'OUT') => {
    const stock = { confirm: vi.fn(), setStatus: vi.fn() };
    const reports = { findActive: async () => ({ productId: 'p1', reason }), resolve: vi.fn() };
    await new ReportInbox(reports as unknown as ReportRepository, stock as unknown as StockService, {} as FlagManager, {} as OpeningHoursService).resolve('r1', 'ph1', 'u1', status);
    expect(reports.resolve).toHaveBeenCalledWith('r1', 'ph1');
    return [stock.confirm.mock.calls.length, stock.setStatus.mock.calls.length];
  };

  it('confirms the record, or corrects it when a status is given', async () => {
    expect(await resolveWith('NOT_THERE')).toEqual([1, 0]);
    expect(await resolveWith('NOT_THERE', 'OUT')).toEqual([0, 1]);
  });
  it('does not refresh the stock time when the pharmacy was only closed', async () => {
    expect(await resolveWith('CLOSED')).toEqual([0, 0]);
  });
});

describe('ExpiryScheduler', () => {
  const HOUR = 60 * 60 * 1000;
  beforeEach(() => vi.useFakeTimers({ now: new Date('2026-12-22T12:00:00Z') }));
  afterEach(() => vi.useRealTimers());

  it('closes reports older than 48 hours at start and every hour, keeps going after a failure, and stops with the app', async () => {
    const expire = vi.fn().mockRejectedValueOnce(new Error('database down')).mockResolvedValue({ count: 0 });
    const scheduler = new ExpiryScheduler({ expire } as unknown as ReportRepository);
    scheduler.onModuleInit();
    await vi.advanceTimersByTimeAsync(2 * HOUR);
    expect(expire).toHaveBeenCalledTimes(3);
    expect(expire).toHaveBeenLastCalledWith(new Date('2026-12-20T14:00:00Z'));
    scheduler.onModuleDestroy();
    await vi.advanceTimersByTimeAsync(3 * HOUR);
    expect(expire).toHaveBeenCalledTimes(3);
  });
});
