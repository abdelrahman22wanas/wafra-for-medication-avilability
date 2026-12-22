import { RankedPharmacies } from "@/features/pharmacy-details/ranked-pharmacies";

export default async function MedicinePharmaciesPage({ params }: PageProps<"/app/medicine/[id]/pharmacies">) {
  return <RankedPharmacies medicineId={(await params).id} />;
}
