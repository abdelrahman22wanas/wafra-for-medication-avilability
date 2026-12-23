import { PharmacyScreen } from "@/features/pharmacy-details/pharmacy-screen";
import { pageTitle } from "@/lib/page-title";

export const generateMetadata = pageTitle("pharmacy.title");

export default async function PharmacyPage({ params }: PageProps<"/app/pharmacy/[id]">) {
  return <PharmacyScreen id={(await params).id} />;
}
