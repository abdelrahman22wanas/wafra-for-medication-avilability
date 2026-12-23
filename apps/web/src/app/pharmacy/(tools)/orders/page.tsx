import { PharmacyOrdersScreen } from "@/features/payment/pharmacy-orders-screen";
import { pageTitle } from "@/lib/page-title";

export const generateMetadata = pageTitle("orders.title");

export default function PharmacyOrdersPage() {
  return <PharmacyOrdersScreen />;
}
