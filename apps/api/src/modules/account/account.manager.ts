import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import type { AuthUser } from '../../common/auth.js';
import type { Role } from '../../generated/prisma/enums.js';
import { toPreferences } from './preference.manager.js';
import { UserRepository } from './user.repository.js';

/** AccountManager from PM2 S1: sign-in, role and account deletion. */
@Injectable()
export class AccountManager {
  constructor(private readonly users: UserRepository) {}

  /** Finds the user for this phone or creates one (first sign-in). */
  signIn(phone: string) {
    return this.users.upsertByPhone(phone);
  }

  /** 1.6 the role is chosen once, right after the first sign-in. */
  async chooseRole(userId: string, role: Role) {
    const user = await this.users.findById(userId);
    if (!user) throw new NotFoundException({ code: 'NO_SUCH_USER', message: 'Account not found.' });
    if (user.role && user.role !== role) {
      throw new ConflictException({
        code: 'ROLE_ALREADY_SET',
        message: 'Your account type is already set. Use a new number for a different type.',
      });
    }
    return this.users.update(userId, { role });
  }

  async me(auth: AuthUser) {
    if (auth.kind === 'admin') {
      const admin = await this.users.findAdminById(auth.id);
      if (!admin) throw new NotFoundException({ code: 'NO_SUCH_USER', message: 'Account not found.' });
      return { kind: 'admin' as const, id: admin.id, role: 'ADMIN' as const, email: admin.email, name: admin.name };
    }
    const user = await this.users.findWithPharmacy(auth.id);
    if (!user) throw new NotFoundException({ code: 'NO_SUCH_USER', message: 'Account not found.' });
    return {
      kind: 'user' as const,
      id: user.id,
      phone: user.phone,
      role: user.role,
      preferences: toPreferences(user.language, user.theme),
      pharmacy: user.pharmacy,
    };
  }

  /** 4.1 deletes the account and personal data. Sessions and the pharmacy go with it (cascade). */
  async deleteAccount(userId: string) {
    const user = await this.users.findById(userId);
    if (user) await this.users.delete(user.id, user.phone);
  }
}
