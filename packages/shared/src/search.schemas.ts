import { z } from 'zod';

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

export interface SearchResultItem extends MedicineSummary {
  availability?: { inStockCount: number; needsCheckCount: number } | null;
}

export interface MedicineDetails extends MedicineSummary {
  barcode: string | null;
  referencePrice: { amountPiastres: number; currency: 'EGP' } | null;
  priceNotice: string;
  prescriptionNotice: string | null;
}

/** Interfaces of other services (PM2). Code against these until they are merged. */
export interface CatalogueReader {
  queryIndex(normalized: string, limit: number): Promise<MedicineSummary[]>;
  getProduct(id: string): Promise<(MedicineSummary & { barcode: string | null; priceAmountPiastres: number | null }) | null>;
  findByBarcode(code: string): Promise<MedicineSummary | null>;
  listCommon(limit: number): Promise<MedicineSummary[]>;
}
export interface StockReader {
  getSummary(productId: string, lat?: number, lng?: number): Promise<{ inStockCount: number; needsCheckCount: number }>;
  hasOpenPharmacyInStock(productId: string, lat?: number, lng?: number): Promise<boolean>;
}
export const CATALOGUE_READER = 'CATALOGUE_READER';
export const STOCK_READER = 'STOCK_READER';
