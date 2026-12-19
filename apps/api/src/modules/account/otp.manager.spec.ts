import { HttpException } from '@nestjs/common';
import { OTP_MAX_ATTEMPTS, OTP_RESEND_COOLDOWN_MS, OTP_TTL_MS, OtpManager } from './otp.manager.js';
import type { PrismaService } from '../../prisma/prisma.service.js';
import type { SmsClient } from './sms.client.js';

interface Row {
  id: string;
  phone: string;
  codeHash: string;
  expiresAt: Date;
  attempts: number;
  status: string;
  createdAt: Date;
}

/** In-memory stand-in for prisma.otpCode, enough for OtpManager. */
function fakeDb(clock: () => Date) {
  const rows: Row[] = [];
  const matches = (r: Row, where: Record<string, unknown>) =>
    Object.entries(where).every(([k, v]) => {
      const field = r[k as keyof Row];
      if (v && typeof v === 'object' && 'in' in v) return (v.in as unknown[]).includes(field);
      if (v && typeof v === 'object' && 'gte' in v) return (field as Date) >= (v.gte as Date);
      return field === v;
    });
  const latest = (list: Row[]) => [...list].sort((a, b) => +b.createdAt - +a.createdAt)[0] ?? null;
  return {
    rows,
    otpCode: {
      findFirst: async ({ where }: { where: Record<string, unknown> }) => latest(rows.filter((r) => matches(r, where))),
      count: async ({ where }: { where: Record<string, unknown> }) => rows.filter((r) => matches(r, where)).length,
      updateMany: async ({ where, data }: { where: Record<string, unknown>; data: Partial<Row> }) => {
        rows.filter((r) => matches(r, where)).forEach((r) => Object.assign(r, data));
      },
      update: async ({ where, data }: { where: { id: string }; data: Partial<Row> }) => {
        Object.assign(rows.find((r) => r.id === where.id)!, data);
      },
      create: async ({ data }: { data: Partial<Row> }) => {
        rows.push({ id: `otp${rows.length}`, attempts: 0, status: 'ACTIVE', createdAt: clock(), ...data } as Row);
      },
    },
  };
}

const PHONE = '+201012345678';

function setup() {
  let now = new Date('2026-12-19T10:00:00Z');
  const clock = () => now;
  const db = fakeDb(clock);
  const sms = { sendCode: async (_p: string, code: string) => code } as unknown as SmsClient;
  const otp = new OtpManager(db as unknown as PrismaService, sms);
  otp.now = clock;
  return { otp, db, advance: (ms: number) => (now = new Date(now.getTime() + ms)) };
}

const errorCode = async (p: Promise<unknown>) => {
  try {
    await p;
    return 'OK';
  } catch (e) {
    return ((e as HttpException).getResponse() as { code: string }).code;
  }
};

describe('OtpManager', () => {
  it('stores only a hash and accepts the right code once', async () => {
    const { otp, db } = setup();
    const { devCode } = await otp.request(PHONE);
    expect(devCode).toMatch(/^\d{6}$/);
    expect(db.rows[0].codeHash).not.toContain(devCode);
    expect(await errorCode(otp.verify(PHONE, devCode!))).toBe('OK');
    expect(await errorCode(otp.verify(PHONE, devCode!))).toBe('NO_ACTIVE_CODE');
  });

  it(`blocks the code after ${OTP_MAX_ATTEMPTS} wrong tries, even if the right code comes next`, async () => {
    const { otp } = setup();
    const { devCode } = await otp.request(PHONE);
    const wrong = devCode === '000000' ? '111111' : '000000';
    for (let i = 1; i < OTP_MAX_ATTEMPTS; i++) {
      expect(await errorCode(otp.verify(PHONE, wrong))).toBe('WRONG_CODE');
    }
    expect(await errorCode(otp.verify(PHONE, wrong))).toBe('CODE_BLOCKED');
    expect(await errorCode(otp.verify(PHONE, devCode!))).toBe('CODE_BLOCKED');
  });

  it('rejects an expired code so the screen can offer resend', async () => {
    const { otp, advance } = setup();
    const { devCode } = await otp.request(PHONE);
    advance(OTP_TTL_MS + 1);
    expect(await errorCode(otp.verify(PHONE, devCode!))).toBe('CODE_EXPIRED');
  });

  it('makes resend wait, then cancels the old code', async () => {
    const { otp, advance } = setup();
    const first = await otp.request(PHONE);
    expect(await errorCode(otp.request(PHONE))).toBe('RESEND_TOO_SOON');
    advance(OTP_RESEND_COOLDOWN_MS);
    const second = await otp.request(PHONE);
    if (first.devCode !== second.devCode) {
      expect(await errorCode(otp.verify(PHONE, first.devCode!))).toBe('WRONG_CODE');
    }
    expect(await errorCode(otp.verify(PHONE, second.devCode!))).toBe('OK');
  });

  it('caps codes per hour', async () => {
    const { otp, advance } = setup();
    for (let i = 0; i < 5; i++) {
      await otp.request(PHONE);
      advance(OTP_RESEND_COOLDOWN_MS);
    }
    expect(await errorCode(otp.request(PHONE))).toBe('TOO_MANY_CODES');
  });
});
