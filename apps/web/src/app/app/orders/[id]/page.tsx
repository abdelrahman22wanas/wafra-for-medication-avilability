import { ReceiptScreen } from "@/features/payment/receipt-screen";

export default async function ReceiptPage({ params, searchParams }: PageProps<"/app/orders/[id]">) {
  return <ReceiptScreen id={(await params).id} isNew={(await searchParams).new === "1"} />;
}
