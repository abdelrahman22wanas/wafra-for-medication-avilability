import { RankedPharmacies } from "@/features/pharmacy-details/ranked-pharmacies";
import { pageTitle } from "@/lib/page-title";

export const generateMetadata = pageTitle("pharmacies.title");

export default async function MedicinePharmaciesPage({ params }: PageProps<"/app/medicine/[id]/pharmacies">) {
  return <RankedPharmacies medicineId={(await params).id} />;
}
