import {
  BadRequestException,
  GoneException,
  HttpException,
  HttpStatus,
  Injectable,
} from '@nestjs/common';
import { createHmac, randomInt, timingSafeEqual } from 'node:crypto';
import { config } from '../../common/config.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import { SmsClient } from './sms.client.js';

export const OTP_TTL_MS = 5 * 60 * 1000; // 1.2 code expires after 5 minutes
export const OTP_MAX_ATTEMPTS = 5; // 1.3 five wrong tries block the code
export const OTP_RESEND_COOLDOWN_MS = 30 * 1000; // 1.4 resend after 30 s
export const OTP_MAX_PER_HOUR = 5;

/** Subset of PrismaService the manager uses, so tests can pass a fake. */
type OtpDb = Pick<PrismaService, 'otpCode'>;

export interface OtpRequestResult {
  expiresAt: Date;
  resendAfterSeconds: number;
  /** Only in dev SMS mode: the code, shown on the screen for the demo. */
  devCode?: string;
}

/** OtpManager from PM2 S1: issues and checks one-time sign-in codes (1.1 to 1.5). */
@Injectable()
export class OtpManager {
  constructor(
    private readonly db: PrismaService,
    private readonly sms: SmsClient,
  ) {}

  /** Overridable in tests. */
  now = () => new Date();

  hash(phone: string, code: string): string {
    return createHmac('sha256', config.jwtSecret)
      .update(`${phone}:${code}`)
      .digest('hex');
  }

  async request(phone: string): Promise<OtpRequestResult> {
    const db = this.db as OtpDb;
    const now = this.now();

    const last = await db.otpCode.findFirst({
      where: { phone },
      orderBy: { createdAt: 'desc' },
    });
    if (last && now.getTime() - last.createdAt.getTime() < OTP_RESEND_COOLDOWN_MS) {
      const wait = Math.ceil(
        (OTP_RESEND_COOLDOWN_MS - (now.getTime() - last.createdAt.getTime())) / 1000,
      );
      throw new HttpException(
        { code: 'RESEND_TOO_SOON', message: `Wait ${wait} s before asking for a new code.`, retryAfterSeconds: wait },
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }
    const lastHour = await db.otpCode.count({
      where: { phone, createdAt: { gte: new Date(now.getTime() - 60 * 60 * 1000) } },
    });
    if (lastHour >= OTP_MAX_PER_HOUR) {
      throw new HttpException(
        { code: 'TOO_MANY_CODES', message: 'Too many codes this hour. Try again later.' },
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }

    // 1.4 a new code cancels the old one
    await db.otpCode.updateMany({
      where: { phone, status: 'ACTIVE' },
      data: { status: 'CANCELLED' },
    });

    const code = String(randomInt(0, 1_000_000)).padStart(6, '0');
    const expiresAt = new Date(now.getTime() + OTP_TTL_MS);
    await db.otpCode.create({
      data: { phone, codeHash: this.hash(phone, code), expiresAt },
    });
    const devCode = await this.sms.sendCode(phone, code);
    return {
      expiresAt,
      resendAfterSeconds: OTP_RESEND_COOLDOWN_MS / 1000,
      ...(devCode ? { devCode } : {}),
    };
  }

  /** Throws a coded error unless the code is right. Marks it used on success. */
  async verify(phone: string, code: string): Promise<void> {
    const db = this.db as OtpDb;
    const otp = await db.otpCode.findFirst({
      where: { phone, status: { in: ['ACTIVE', 'BLOCKED'] } },
      orderBy: { createdAt: 'desc' },
    });
    if (!otp) {
      throw new BadRequestException({ code: 'NO_ACTIVE_CODE', message: 'Ask for a new code.' });
    }
    if (otp.status === 'BLOCKED') {
      throw new HttpException(
        { code: 'CODE_BLOCKED', message: 'Too many wrong tries. Ask for a new code.' },
        HttpStatus.LOCKED,
      );
    }
    if (otp.expiresAt.getTime() <= this.now().getTime()) {
      throw new GoneException({ code: 'CODE_EXPIRED', message: 'This code has expired. Ask for a new one.' });
    }

    // Count the try before checking the code, in one atomic update. Reading `attempts` and writing it back
    // later would let many parallel guesses share one try and get past the limit.
    const claimed = await db.otpCode.updateMany({
      where: { id: otp.id, status: 'ACTIVE', attempts: { lt: OTP_MAX_ATTEMPTS } },
      data: { attempts: { increment: 1 } },
    });
    if (claimed.count === 0) {
      throw new HttpException(
        { code: 'CODE_BLOCKED', message: 'Too many wrong tries. Ask for a new code.' },
        HttpStatus.LOCKED,
      );
    }

    const expected = Buffer.from(otp.codeHash, 'hex');
    const given = Buffer.from(this.hash(phone, code), 'hex');
    if (!timingSafeEqual(expected, given)) {
      const attempts = (await db.otpCode.findFirst({ where: { id: otp.id } }))?.attempts ?? OTP_MAX_ATTEMPTS;
      if (attempts >= OTP_MAX_ATTEMPTS) {
        await db.otpCode.updateMany({ where: { id: otp.id, status: 'ACTIVE' }, data: { status: 'BLOCKED' } });
        throw new HttpException(
          { code: 'CODE_BLOCKED', message: 'Too many wrong tries. Ask for a new code.' },
          HttpStatus.LOCKED,
        );
      }
      throw new BadRequestException({
        code: 'WRONG_CODE',
        message: 'That code is not right.',
        attemptsLeft: OTP_MAX_ATTEMPTS - attempts,
      });
    }

    // Only one request can turn the code from ACTIVE to USED, so it works once even if sent twice at the same time.
    const used = await db.otpCode.updateMany({ where: { id: otp.id, status: 'ACTIVE' }, data: { status: 'USED' } });
    if (used.count === 0) {
      throw new BadRequestException({ code: 'NO_ACTIVE_CODE', message: 'Ask for a new code.' });
    }
  }
}
