import { redirect } from "next/navigation";
import { CheckoutScreen } from "@/features/payment/checkout-screen";
import { pageTitle } from "@/lib/page-title";

export const generateMetadata = pageTitle("orders.sheetTitle");

export default async function CheckoutPage({ searchParams }: PageProps<"/app/checkout">) {
  const { medicine, record } = await searchParams;
  if (typeof medicine !== "string" || typeof record !== "string") redirect("/app/orders");
  return <CheckoutScreen medicineId={medicine} recordId={record} />;
}
