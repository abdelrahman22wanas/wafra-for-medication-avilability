export interface MedicineRecord {
  id: string;
  name: string;
  activeIngredient: string;
  strength: string;
  form: string;
}

export class EquivalenceEngine {
  findEquivalent(
    target: MedicineRecord,
    medicines: MedicineRecord[],
  ) {
    const normalize = (value: string) =>
      value.trim().toLowerCase().replace(/\s+/g, ' ');

    const matches = medicines.filter((medicine) => {
      if (medicine.id === target.id) return false;

      return (
        normalize(medicine.activeIngredient) ===
          normalize(target.activeIngredient) &&
        normalize(medicine.strength) === normalize(target.strength) &&
        normalize(medicine.form) === normalize(target.form)
      );
    });

    return {
      targetMedicine: target.name,
      matchingCount: matches.length,
      equivalents: matches,
      medicalNotice:
        'Confirm with your pharmacist before switching medicines.',
    };
  }
}
