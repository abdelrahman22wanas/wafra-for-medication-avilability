import type { PharmacyStatus } from '../../generated/prisma/enums.js';

export const DIRECTORY_REPOSITORY = Symbol('DIRECTORY_REPOSITORY');

export interface ListedFilter {
  q?: string;
  /** An area code, or NONE for addresses that do not name a town. */
  area?: string;
  page: number;
}

export interface DirectoryRepository {
  findAll(status?: string): Promise<unknown[]>;
  suspend(id: string, adminId: string, reason: string): Promise<unknown>;
  reactivate(id: string, adminId: string): Promise<unknown>;
  update(id: string, data: Record<string, unknown>): Promise<unknown>;
  findListed(filter: ListedFilter): Promise<{ total: number; pages: number; pharmacies: unknown[] }>;
  countAreas(): Promise<{ area: string | null; count: number }[]>;
}

export type Move = { from: PharmacyStatus; to: 'APPROVED' | 'SUSPENDED' };
