import { redirect } from "next/navigation";
import { CheckoutScreen } from "@/features/payment/checkout-screen";

export default async function CheckoutPage({ searchParams }: PageProps<"/app/checkout">) {
  const { medicine, record } = await searchParams;
  if (typeof medicine !== "string" || typeof record !== "string") redirect("/app/orders");
  return <CheckoutScreen medicineId={medicine} recordId={record} />;
}
