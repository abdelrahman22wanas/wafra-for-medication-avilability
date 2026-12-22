import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpException,
  HttpStatus,
  Param,
  Post,
  Put,
  Query,
  Res,
  UnauthorizedException,
} from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import type { Response } from 'express';
import { z } from 'zod';
import { type AuthUser, CurrentUser, Public } from '../../common/auth.js';
import { ZodPipe } from '../../common/zod.pipe.js';
import { AccountManager } from './account.manager.js';
import { OtpManager } from './otp.manager.js';
import { verifyPassword } from './password.js';
import { normalizeEgyptPhone } from './phone.js';
import { PolicyProvider } from './policy.provider.js';
import { PreferenceManager } from './preference.manager.js';
import { SessionManager } from './session.manager.js';
import { UserRepository } from './user.repository.js';

const phoneField = z.string().transform((v, ctx) => {
  const phone = normalizeEgyptPhone(v);
  if (!phone) {
    ctx.addIssue({ code: 'custom', message: 'Enter an Egyptian mobile number, e.g. 010 1234 5678.' });
    return z.NEVER;
  }
  return phone;
});

const otpRequest = z.object({ phone: phoneField });
const otpVerify = z.object({ phone: phoneField, code: z.string().regex(/^\d{6}$/, 'The code has 6 digits.') });
const roleBody = z.object({ role: z.enum(['PATIENT', 'PHARMACIST']) });
const adminLogin = z.object({ email: z.email().toLowerCase(), password: z.string().min(1) });
const preferencesBody = z
  .object({ language: z.enum(['ar', 'en']), theme: z.enum(['light', 'dark', 'system']) })
  .partial();

// Simple brute-force brake for the admin form: 5 failures lock that email for 15 minutes.
const adminFailures = new Map<string, { count: number; until: number }>();

/** AccountController from PM2 S1 (UC1, UC2). */
@ApiTags('account')
@Controller()
export class AccountController {
  constructor(
    private readonly otp: OtpManager,
    private readonly accounts: AccountManager,
    private readonly sessions: SessionManager,
    private readonly policies: PolicyProvider,
    private readonly preferenceManager: PreferenceManager,
    private readonly users: UserRepository,
  ) {}

  @Public()
  @Post('auth/otp/request')
  @HttpCode(200)
  requestCode(@Body(new ZodPipe(otpRequest)) body: z.infer<typeof otpRequest>) {
    return this.otp.request(body.phone);
  }

  @Public()
  @Post('auth/otp/verify')
  @HttpCode(200)
  async verifyCode(
    @Body(new ZodPipe(otpVerify)) body: z.infer<typeof otpVerify>,
    @Res({ passthrough: true }) res: Response,
  ) {
    await this.otp.verify(body.phone, body.code);
    const user = await this.accounts.signIn(body.phone);
    await this.sessions.startForUser(res, user.id, user.role);
    return { user: { id: user.id, role: user.role }, needsRole: user.role === null };
  }

  @Post('auth/role')
  @HttpCode(200)
  async chooseRole(
    @CurrentUser() auth: AuthUser,
    @Body(new ZodPipe(roleBody)) body: z.infer<typeof roleBody>,
    @Res({ passthrough: true }) res: Response,
  ) {
    if (auth.kind !== 'user') throw new BadRequestException({ code: 'NOT_A_USER', message: 'Admins have no role to pick.' });
    const user = await this.accounts.chooseRole(auth.id, body.role);
    if (auth.sessionId) {
      await this.sessions.refresh(res, { sub: user.id, sid: auth.sessionId, kind: 'user', role: user.role });
    }
    return { user: { id: user.id, role: user.role } };
  }

  @Public()
  @Post('auth/logout')
  @HttpCode(200)
  async logout(@CurrentUser() auth: AuthUser | undefined, @Res({ passthrough: true }) res: Response) {
    if (auth?.sessionId) await this.sessions.revoke(auth.sessionId);
    this.sessions.clearCookie(res);
    return { ok: true };
  }

  @Public()
  @Post('admin/auth/login')
  @HttpCode(200)
  async adminLogin(
    @Body(new ZodPipe(adminLogin)) body: z.infer<typeof adminLogin>,
    @Res({ passthrough: true }) res: Response,
  ) {
    const lock = adminFailures.get(body.email);
    if (lock && lock.until > Date.now()) {
      throw new HttpException({ code: 'TOO_MANY_TRIES', message: 'Too many tries. Wait 15 minutes.' }, HttpStatus.TOO_MANY_REQUESTS);
    }
    const admin = await this.users.findAdminByEmail(body.email);
    const ok = admin ? await verifyPassword(body.password, admin.passwordHash) : false;
    if (!admin || !ok) {
      const count = (lock?.count ?? 0) + 1;
      adminFailures.set(body.email, { count, until: count >= 5 ? Date.now() + 15 * 60 * 1000 : 0 });
      throw new UnauthorizedException({ code: 'BAD_CREDENTIALS', message: 'Email or password is not right.' });
    }
    adminFailures.delete(body.email);
    await this.sessions.startForAdmin(res, admin.id);
    return { admin: { id: admin.id, name: admin.name, email: admin.email } };
  }

  @Get('me')
  me(@CurrentUser() auth: AuthUser) {
    return this.accounts.me(auth);
  }

  @Get('me/preferences')
  preferences(@CurrentUser() auth: AuthUser) {
    this.requireUser(auth);
    return this.preferenceManager.get(auth.id);
  }

  @Put('me/preferences')
  setPreferences(
    @CurrentUser() auth: AuthUser,
    @Body(new ZodPipe(preferencesBody)) body: z.infer<typeof preferencesBody>,
  ) {
    this.requireUser(auth);
    return this.preferenceManager.set(auth.id, body);
  }

  @Delete('me')
  async deleteMe(@CurrentUser() auth: AuthUser, @Res({ passthrough: true }) res: Response) {
    this.requireUser(auth);
    await this.accounts.deleteAccount(auth.id);
    this.sessions.clearCookie(res);
    return { ok: true };
  }

  @Public()
  @Get('policies/:type')
  policy(@Param('type') type: string, @Query('lang') lang?: string) {
    return this.policies.get(type, lang);
  }

  private requireUser(auth: AuthUser) {
    if (auth.kind !== 'user') {
      throw new BadRequestException({ code: 'NOT_A_USER', message: 'Only patient and pharmacist accounts have this.' });
    }
  }
}
