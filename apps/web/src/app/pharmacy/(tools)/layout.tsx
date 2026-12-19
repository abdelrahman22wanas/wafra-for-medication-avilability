import { redirect } from "next/navigation";
import { BottomNav } from "@/components/shell/bottom-nav";
import { PHARMACY_NAV } from "@/components/shell/nav-config";
import { serverApi } from "@/lib/server";

/**
 * Pharmacy tools shell. Only an APPROVED pharmacy gets here:
 * no pharmacy yet → registration, anything else → the status page (UC12).
 */
export default async function PharmacyToolsLayout({ children }: LayoutProps<"/pharmacy">) {
  const s = await serverApi<{ status: string }>("/pharmacies/me/status");
  if (!s) redirect("/login");
  if (s.status === "NONE") redirect("/pharmacy/register");
  if (s.status !== "APPROVED") redirect("/pharmacy/pending");
  return (
    <div className="mx-auto flex min-h-dvh max-w-md flex-col pb-24">
      {children}
      <BottomNav items={PHARMACY_NAV} />
    </div>
  );
}
