import {
  type CanActivate,
  type ExecutionContext,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import {
  type AppRole,
  type AuthedRequest,
  type AuthUser,
  IS_PUBLIC,
  ROLES,
} from '../../common/auth.js';
import { config, SESSION_COOKIE } from '../../common/config.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import { SessionManager } from './session.manager.js';

/**
 * Global guard. Every route needs a signed-in user unless it has @Public().
 * @Roles(...) narrows it to some roles. In dev (DEV_AUTH=true) an `x-dev-user: <user or admin id>`
 * header signs in as that seeded account, so other modules can work before the web login is ready.
 */
@Injectable()
export class AuthGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly sessions: SessionManager,
    private readonly db: PrismaService,
  ) {}

  async canActivate(ctx: ExecutionContext): Promise<boolean> {
    const targets = [ctx.getHandler(), ctx.getClass()];
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC, targets);
    const roles = this.reflector.getAllAndOverride<AppRole[] | undefined>(ROLES, targets);
    const req = ctx.switchToHttp().getRequest<AuthedRequest>();

    const user = await this.resolveUser(req);
    if (user) req.user = user;
    if (isPublic) return true;

    if (!user) {
      throw new UnauthorizedException({ code: 'NOT_SIGNED_IN', message: 'Please sign in.' });
    }
    if (roles?.length && (!user.role || !roles.includes(user.role))) {
      throw new ForbiddenException({ code: 'WRONG_ROLE', message: 'This page is not for your account type.' });
    }
    return true;
  }

  private async resolveUser(req: AuthedRequest): Promise<AuthUser | null> {
    const cookies = (req as { cookies?: Record<string, string> }).cookies;
    const bearer = req.headers.authorization?.match(/^Bearer (.+)$/)?.[1];
    const token = cookies?.[SESSION_COOKIE] ?? bearer;

    if (token) {
      const payload = await this.sessions.verify(token);
      if (payload) {
        const session = await this.db.session.findUnique({
          where: { id: payload.sid },
          include: { user: { select: { id: true, role: true } } },
        });
        const valid = session && !session.revokedAt && session.expiresAt > new Date();
        if (valid && payload.kind === 'admin' && session.adminId) {
          return { id: session.adminId, kind: 'admin', role: 'ADMIN', sessionId: session.id };
        }
        if (valid && payload.kind === 'user' && session.user) {
          // Role read from the database, so a role change applies at once.
          return { id: session.user.id, kind: 'user', role: session.user.role, sessionId: session.id };
        }
      }
    }

    const devId = req.headers['x-dev-user'];
    if (config.devAuth && typeof devId === 'string' && devId) {
      const u = await this.db.user.findUnique({ where: { id: devId }, select: { id: true, role: true } });
      if (u) return { id: u.id, kind: 'user', role: u.role, sessionId: null };
      const a = await this.db.admin.findUnique({ where: { id: devId }, select: { id: true } });
      if (a) return { id: a.id, kind: 'admin', role: 'ADMIN', sessionId: null };
    }
    return null;
  }
}
