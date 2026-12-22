import { PharmacyScreen } from "@/features/pharmacy-details/pharmacy-screen";

export default async function PharmacyPage({ params }: PageProps<"/app/pharmacy/[id]">) {
  return <PharmacyScreen id={(await params).id} />;
}
