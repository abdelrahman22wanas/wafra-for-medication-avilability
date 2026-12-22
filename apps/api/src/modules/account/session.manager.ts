import { Injectable } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import type { Response } from 'express';
import { config, SESSION_COOKIE } from '../../common/config.js';
import type { AppRole } from '../../common/auth.js';
import { PrismaService } from '../../prisma/prisma.service.js';

const USER_SESSION_MS = 30 * 24 * 60 * 60 * 1000; // 30 days on a phone
const ADMIN_SESSION_MS = 12 * 60 * 60 * 1000; // one working day

export interface SessionToken {
  sub: string;
  sid: string;
  kind: 'user' | 'admin';
  role: AppRole | null;
}

/** SessionManager from PM2 S1: one Session row per signed-in device, sent as a JWT in an httpOnly cookie. */
@Injectable()
export class SessionManager {
  constructor(
    private readonly db: PrismaService,
    private readonly jwt: JwtService,
  ) {}

  async startForUser(res: Response, userId: string, role: AppRole | null) {
    const expiresAt = new Date(Date.now() + USER_SESSION_MS);
    const session = await this.db.session.create({ data: { userId, expiresAt } });
    this.writeCookie(res, { sub: userId, sid: session.id, kind: 'user', role }, expiresAt);
  }

  async startForAdmin(res: Response, adminId: string) {
    const expiresAt = new Date(Date.now() + ADMIN_SESSION_MS);
    const session = await this.db.session.create({ data: { adminId, expiresAt } });
    this.writeCookie(res, { sub: adminId, sid: session.id, kind: 'admin', role: 'ADMIN' }, expiresAt);
  }

  /** Re-issues the cookie for the same session, e.g. after the role changes. */
  async refresh(res: Response, token: SessionToken) {
    const session = await this.db.session.findUnique({ where: { id: token.sid } });
    if (session) this.writeCookie(res, token, session.expiresAt);
  }

  async verify(token: string): Promise<SessionToken | null> {
    try {
      return await this.jwt.verifyAsync<SessionToken>(token, { secret: config.jwtSecret });
    } catch {
      return null;
    }
  }

  async revoke(sessionId: string) {
    await this.db.session.updateMany({
      where: { id: sessionId, revokedAt: null },
      data: { revokedAt: new Date() },
    });
  }

  clearCookie(res: Response) {
    res.clearCookie(SESSION_COOKIE, { path: '/' });
  }

  private writeCookie(res: Response, payload: SessionToken, expiresAt: Date) {
    const token = this.jwt.sign(
      { ...payload },
      { secret: config.jwtSecret, expiresIn: Math.floor((expiresAt.getTime() - Date.now()) / 1000) },
    );
    res.cookie(SESSION_COOKIE, token, {
      httpOnly: true,
      sameSite: 'lax',
      secure: config.isProduction,
      path: '/',
      expires: expiresAt,
    });
  }
}
