import { MedicineScreen } from "@/features/information/medicine-screen";

export default async function MedicinePage({ params }: PageProps<"/app/medicine/[id]">) {
  return <MedicineScreen id={(await params).id} />;
}
