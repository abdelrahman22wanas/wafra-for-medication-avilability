import { z } from 'zod';
import type { MedicineUse } from './medicine-uses.js';

export const langSchema = z.enum(['ar', 'en']).default('ar');
const bool = z.enum(['true', 'false']).transform((v) => v === 'true');

export const suggestQuerySchema = z.object({
  q: z.string().trim().min(1).max(80),
  lang: langSchema,
});

export const searchQuerySchema = z.object({
  q: z.string().trim().min(1).max(80),
  inStock: bool.optional(),
  openNow: bool.optional(),
  lat: z.coerce.number().min(-90).max(90).optional(),
  lng: z.coerce.number().min(-180).max(180).optional(),
});

export const barcodeParamSchema = z.object({
  code: z.string().regex(/^\d{8,14}$/, 'Barcode must be 8 to 14 digits'),
});

export const barcodeLinkSchema = z.object({
  code: z.string().regex(/^\d{8,14}$/),
  productId: z.string().min(1),
});

export interface MedicineSummary {
  id: string;
  nameAr: string;
  nameEn: string;
  strength: string | null;
  form: string | null;
  packSize: string | null;
  activeIngredients: string[];
  prescriptionRequired: boolean | null; // null = not known, never show it as "no"
}

/** Approved pharmacies that have it in stock, and how many of those a patient reported. With the "open now" filter, only the open ones. */
export interface Availability {
  inStockCount: number;
  needsCheckCount: number;
}
export const NOT_IN_STOCK: Availability = { inStockCount: 0, needsCheckCount: 0 };

export interface SearchResultItem extends MedicineSummary {
  availability: Availability;
}

export interface MedicineDetails extends MedicineSummary {
  barcode: string | null;
  manufacturer: string | null;
  uses: MedicineUse[]; // empty = not known
  referencePrice: { amountPiastres: number; currency: 'EGP' } | null;
  priceNotice: string;
  prescriptionNotice: string | null;
}

/** Interfaces of other services (PM2). Code against these until they are merged. */
export interface CatalogueReader {
  /** With `among`, only these product ids can match. */
  queryIndex(normalized: string, limit: number, among?: string[]): Promise<MedicineSummary[]>;
  getProduct(id: string): Promise<(MedicineSummary & { barcode: string | null; manufacturer: string | null; uses: MedicineUse[]; priceAmountPiastres: number | null }) | null>;
  findByBarcode(code: string): Promise<MedicineSummary | null>;
  listCommon(limit: number): Promise<MedicineSummary[]>;
}
export interface StockReader {
  /** How many approved pharmacies have each medicine in stock. Medicines that none has are left out. */
  countPharmaciesInStock(filter: { productIds?: string[]; openNow?: boolean }): Promise<Map<string, Availability>>;
}
export const CATALOGUE_READER = 'CATALOGUE_READER';
export const STOCK_READER = 'STOCK_READER';
