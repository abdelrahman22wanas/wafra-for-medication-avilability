import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import type { AuthUser } from '../../common/auth.js';
import type { Role } from '../../generated/prisma/enums.js';
import { toPreferences } from './preference.manager.js';
import type { Profile } from './profile.js';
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

  async setProfile(userId: string, profile: Profile) {
    try {
      const { name, username } = await this.users.update(userId, profile);
      return { name, username };
    } catch (e) {
      // P2002: the database keeps usernames unique, also when two people pick one at the same moment.
      if ((e as { code?: string }).code === 'P2002') {
        throw new ConflictException({ code: 'USERNAME_TAKEN', message: 'Someone else uses this username.' });
      }
      throw e;
    }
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
      name: user.name,
      username: user.username,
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
