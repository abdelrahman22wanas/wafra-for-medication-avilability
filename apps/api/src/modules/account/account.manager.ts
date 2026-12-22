import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import type { AuthUser } from '../../common/auth.js';
import type { Role, Theme } from '../../generated/prisma/enums.js';
import { PrismaService } from '../../prisma/prisma.service.js';

export interface Preferences {
  language: 'ar' | 'en';
  theme: 'light' | 'dark' | 'system';
}

/** AccountManager, PreferenceManager and UserRepository from PM2 S1. */
@Injectable()
export class AccountManager {
  constructor(private readonly db: PrismaService) {}

  /** Finds the user for this phone or creates one (first sign-in). */
  async signIn(phone: string) {
    return this.db.user.upsert({
      where: { phone },
      create: { phone },
      update: { lastLoginAt: new Date() },
    });
  }

  /** 1.6 the role is chosen once, right after the first sign-in. */
  async chooseRole(userId: string, role: Role) {
    const user = await this.db.user.findUnique({ where: { id: userId } });
    if (!user) throw new NotFoundException({ code: 'NO_SUCH_USER', message: 'Account not found.' });
    if (user.role && user.role !== role) {
      throw new ConflictException({
        code: 'ROLE_ALREADY_SET',
        message: 'Your account type is already set. Use a new number for a different type.',
      });
    }
    return this.db.user.update({ where: { id: userId }, data: { role } });
  }

  async me(auth: AuthUser) {
    if (auth.kind === 'admin') {
      const admin = await this.db.admin.findUnique({ where: { id: auth.id } });
      if (!admin) throw new NotFoundException({ code: 'NO_SUCH_USER', message: 'Account not found.' });
      return { kind: 'admin' as const, id: admin.id, role: 'ADMIN' as const, email: admin.email, name: admin.name };
    }
    const user = await this.db.user.findUnique({
      where: { id: auth.id },
      include: { pharmacy: { select: { id: true, name: true, status: true } } },
    });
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

  async getPreferences(userId: string): Promise<Preferences> {
    const user = await this.db.user.findUniqueOrThrow({ where: { id: userId } });
    return toPreferences(user.language, user.theme);
  }

  async setPreferences(userId: string, prefs: Partial<Preferences>): Promise<Preferences> {
    const user = await this.db.user.update({
      where: { id: userId },
      data: {
        ...(prefs.language ? { language: prefs.language } : {}),
        ...(prefs.theme ? { theme: prefs.theme.toUpperCase() as Theme } : {}),
      },
    });
    return toPreferences(user.language, user.theme);
  }

  /** 4.1 deletes the account and personal data. Sessions and the pharmacy go with it (cascade). */
  async deleteAccount(userId: string) {
    const user = await this.db.user.findUnique({ where: { id: userId } });
    if (!user) return;
    await this.db.$transaction([
      this.db.otpCode.deleteMany({ where: { phone: user.phone } }),
      this.db.user.delete({ where: { id: userId } }),
    ]);
  }
}

function toPreferences(language: string, theme: Theme): Preferences {
  return {
    language: language === 'en' ? 'en' : 'ar',
    theme: theme.toLowerCase() as Preferences['theme'],
  };
}
