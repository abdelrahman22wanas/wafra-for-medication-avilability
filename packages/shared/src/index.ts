// Shared enums, zod schemas and DTO types used by apps/web and apps/api.
// Change this package only in its own small PR (team rule 9).

export enum Role {
  PATIENT = 'PATIENT',
  PHARMACIST = 'PHARMACIST',
  ADMIN = 'ADMIN',
}

export enum StockStatus {
  IN_STOCK = 'IN_STOCK',
  LOW = 'LOW',
  OUT = 'OUT',
}

export enum VerificationStatus {
  PENDING = 'PENDING',
  APPROVED = 'APPROVED',
  REJECTED = 'REJECTED',
  SUSPENDED = 'SUSPENDED',
}

export enum ReportReason {
  NOT_THERE = 'NOT_THERE',
  WRONG_ITEM = 'WRONG_ITEM',
  CLOSED = 'CLOSED',
}

export * from './medicine-uses.js';
export * from './query-normalizer.js';
export * from './search.schemas.js';
