import type { ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { type AppRole, IS_PUBLIC, ROLES } from '../../common/auth.js';
import type { PrismaService } from '../../prisma/prisma.service.js';
import { AuthGuard } from './auth.guard.js';
import type { SessionManager, SessionToken } from './session.manager.js';

const future = new Date(Date.now() + 60_000);

function makeGuard(meta: { public?: boolean; roles?: AppRole[] }, session: Record<string, unknown> | null) {
  const reflector = {
    getAllAndOverride: (key: string) => (key === IS_PUBLIC ? meta.public : key === ROLES ? meta.roles : undefined),
  } as unknown as Reflector;
  const sessions = {
    verify: async (t: string): Promise<SessionToken | null> =>
      t === 'good' ? { sub: 'u1', sid: 's1', kind: (session?.adminId ? 'admin' : 'user') as 'user', role: null } : null,
  } as unknown as SessionManager;
  const db = { session: { findUnique: async () => session } } as unknown as PrismaService;
  return new AuthGuard(reflector, sessions, db);
}

function ctx(cookie?: string) {
  const req: Record<string, unknown> = { headers: {}, cookies: cookie ? { wafra_session: cookie } : {} };
  const c = {
    getHandler: () => null,
    getClass: () => null,
    switchToHttp: () => ({ getRequest: () => req }),
  } as unknown as ExecutionContext;
  return { c, req };
}

const userSession = (role: string | null, extra: Record<string, unknown> = {}) => ({
  id: 's1',
  expiresAt: future,
  revokedAt: null,
  adminId: null,
  user: { id: 'u1', role },
  ...extra,
});

const status = async (p: Promise<boolean>) => {
  try {
    return await p;
  } catch (e) {
    return (e as { getStatus(): number }).getStatus();
  }
};

describe('AuthGuard', () => {
  it('lets public routes through without a cookie', async () => {
    const { c } = ctx();
    expect(await status(makeGuard({ public: true }, null).canActivate(c))).toBe(true);
  });

  it('returns 401 without a valid session', async () => {
    expect(await status(makeGuard({}, null).canActivate(ctx().c))).toBe(401);
    expect(await status(makeGuard({}, userSession('PATIENT')).canActivate(ctx('forged').c))).toBe(401);
  });

  it('returns 401 for a revoked session (after logout)', async () => {
    const s = userSession('PATIENT', { revokedAt: new Date() });
    expect(await status(makeGuard({}, s).canActivate(ctx('good').c))).toBe(401);
  });

  it('checks roles and attaches the user', async () => {
    const { c, req } = ctx('good');
    expect(await status(makeGuard({ roles: ['PHARMACIST'] }, userSession('PHARMACIST')).canActivate(c))).toBe(true);
    expect(req.user).toMatchObject({ id: 'u1', kind: 'user', role: 'PHARMACIST' });
    expect(await status(makeGuard({ roles: ['ADMIN'] }, userSession('PHARMACIST')).canActivate(ctx('good').c))).toBe(403);
  });

  it('refuses role routes to a new user who has not picked a role', async () => {
    expect(await status(makeGuard({ roles: ['PATIENT'] }, userSession(null)).canActivate(ctx('good').c))).toBe(403);
    expect(await status(makeGuard({}, userSession(null)).canActivate(ctx('good').c))).toBe(true);
  });

  it('treats an admin session as role ADMIN', async () => {
    const s = { id: 's1', expiresAt: future, revokedAt: null, adminId: 'a1', user: null };
    const { c, req } = ctx('good');
    expect(await status(makeGuard({ roles: ['ADMIN'] }, s).canActivate(c))).toBe(true);
    expect(req.user).toMatchObject({ id: 'a1', kind: 'admin', role: 'ADMIN' });
  });
});
