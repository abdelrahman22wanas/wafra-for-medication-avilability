import { OrdersScreen } from "@/features/payment/orders-screen";
import { pageTitle } from "@/lib/page-title";

export const generateMetadata = pageTitle("orders.title");

export default function OrdersPage() {
  return <OrdersScreen />;
}
