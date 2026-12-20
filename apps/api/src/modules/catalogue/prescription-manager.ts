export interface PrescriptionMedicine {
  medicineName: string;
  requiresPrescription: boolean | null;
}

export class PrescriptionManager {
  generateReport(medicines: PrescriptionMedicine[]) {
    return {
      totalMedicines: medicines.length,
      prescriptionRequired: medicines.filter(
        (medicine) => medicine.requiresPrescription === true,
      ),
      noPrescriptionRequired: medicines.filter(
        (medicine) => medicine.requiresPrescription === false,
      ),
      needsReview: medicines.filter(
        (medicine) => medicine.requiresPrescription === null,
      ),
      reviewMessage:
        'Prescription status must be verified against an authoritative source.',
    };
  }
}
