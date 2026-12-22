import { redirect } from "next/navigation";
import { PHARMACY_NAV } from "@/components/shell/nav-config";
import { AppShell } from "@/components/site/app-shell";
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
    <AppShell items={PHARMACY_NAV} home="/pharmacy">
      {children}
    </AppShell>
  );
}
