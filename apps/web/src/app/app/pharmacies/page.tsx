import { getTranslations } from "next-intl/server";
import { PharmaciesScreen } from "@/features/directory/pharmacies-screen";

export async function generateMetadata() {
  return { title: (await getTranslations("pharmacies"))("title") };
}

export default function PharmaciesPage() {
  return <PharmaciesScreen />;
}
