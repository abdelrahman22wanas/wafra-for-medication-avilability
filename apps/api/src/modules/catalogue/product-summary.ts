import type { MedicineSummary } from '@wafra/shared';
import type { ProductWithIngredients } from './product.repository.js';

export function summary(p: ProductWithIngredients): MedicineSummary {
  return {
    id: p.id,
    nameEn: p.tradeName,
    nameAr: p.tradeNameAr ?? p.tradeName,
    strength: p.strength,
    form: p.form === 'OTHER' ? null : p.form,
    packSize: p.packSize === null ? null : String(p.packSize),
    activeIngredients: p.ingredients.map((i) => i.activeIngredient.name),
    prescriptionRequired: p.requiresPrescription,
  };
}
