import {
  createParamDecorator,
  type ExecutionContext,
  SetMetadata,
} from '@nestjs/common';
import type { Request } from 'express';

/**
 * Auth building blocks every module uses (owner M1).
 *
 *   @Public()                       no sign-in needed
 *   @Roles('PATIENT')               only these roles; without it any signed-in user
 *   @CurrentUser() user: AuthUser   the signed-in user
 *
 * The guard itself is registered globally in AccountModule.
 */

export type AppRole = 'PATIENT' | 'PHARMACIST' | 'ADMIN';

export interface AuthUser {
  id: string;
  kind: 'user' | 'admin';
  /** null for a new user who has not picked a role yet */
  role: AppRole | null;
  sessionId: string | null;
}

export type AuthedRequest = Request & { user?: AuthUser };

export const IS_PUBLIC = 'wafra:isPublic';
export const ROLES = 'wafra:roles';

export const Public = () => SetMetadata(IS_PUBLIC, true);
export const Roles = (...roles: AppRole[]) => SetMetadata(ROLES, roles);

export const CurrentUser = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext): AuthUser | undefined =>
    ctx.switchToHttp().getRequest<AuthedRequest>().user,
);
