import { MedicineScreen } from "@/features/information/medicine-screen";
import { pageTitle } from "@/lib/page-title";

export const generateMetadata = pageTitle("medicine.title");

export default async function MedicinePage({ params }: PageProps<"/app/medicine/[id]">) {
  return <MedicineScreen id={(await params).id} />;
}
