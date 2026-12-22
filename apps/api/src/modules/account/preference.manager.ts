import { Injectable, NotFoundException } from '@nestjs/common';
import type { Theme } from '../../generated/prisma/enums.js';
import { UserRepository } from './user.repository.js';

export interface Preferences {
  language: 'ar' | 'en';
  theme: 'light' | 'dark' | 'system';
}

/** PreferenceManager from PM2 S1: language and theme. */
@Injectable()
export class PreferenceManager {
  constructor(private readonly users: UserRepository) {}

  async get(userId: string): Promise<Preferences> {
    const user = await this.users.findById(userId);
    if (!user) throw new NotFoundException({ code: 'NO_SUCH_USER', message: 'Account not found.' });
    return toPreferences(user.language, user.theme);
  }

  async set(userId: string, prefs: Partial<Preferences>): Promise<Preferences> {
    const user = await this.users.update(userId, {
      ...(prefs.language ? { language: prefs.language } : {}),
      ...(prefs.theme ? { theme: prefs.theme.toUpperCase() as Theme } : {}),
    });
    return toPreferences(user.language, user.theme);
  }
}

export function toPreferences(language: string, theme: Theme): Preferences {
  return {
    language: language === 'en' ? 'en' : 'ar',
    theme: theme.toLowerCase() as Preferences['theme'],
  };
}
