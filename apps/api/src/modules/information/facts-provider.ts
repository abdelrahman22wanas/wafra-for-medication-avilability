import { Injectable } from '@nestjs/common';
import { type MedicineSummary } from '@wafra/shared';

@Injectable()
export class FactsProvider {
  build(p: MedicineSummary & { barcode: string | null; manufacturer: string | null }) {
    return {
      id: p.id, nameAr: p.nameAr, nameEn: p.nameEn, strength: p.strength, form: p.form,
      packSize: p.packSize, activeIngredients: p.activeIngredients,
      prescriptionRequired: p.prescriptionRequired, barcode: p.barcode, manufacturer: p.manufacturer,
    };
  }
}
