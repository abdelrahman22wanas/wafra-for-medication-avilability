import { PATIENT_NAV } from "@/components/shell/nav-config";
import { AppShell } from "@/components/site/app-shell";

/** Patient area: website frame on wide screens, tab bar on phones. */
export default function PatientLayout({ children }: LayoutProps<"/app">) {
  return (
    <AppShell items={PATIENT_NAV} home="/app" search>
      {children}
    </AppShell>
  );
}
