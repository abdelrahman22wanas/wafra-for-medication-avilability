import { PATIENT_NAV } from "@/components/shell/nav-config";
import { AppShell } from "@/components/site/app-shell";
import { requireProfile } from "@/lib/server";

/** Patient area: website frame on wide screens, tab bar on phones. */
export default async function PatientLayout({ children }: LayoutProps<"/app">) {
  await requireProfile();
  return (
    <AppShell items={PATIENT_NAV} home="/app" search>
      {children}
    </AppShell>
  );
}
