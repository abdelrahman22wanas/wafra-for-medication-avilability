import type { MedicineUse } from '@wafra/shared';

/** One line of medicines.json.gz. */
export type MedicineRow = [
  id: string, nameEn: string, nameAr: string | null, strength: string | null, form: string,
  packSize: number | null, price: number | null, barcode: string | null, ingredients: string[],
  manufacturer: string | null, uses: MedicineUse[],
];
