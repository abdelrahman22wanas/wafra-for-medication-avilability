import { BottomNav } from "@/components/shell/bottom-nav";
import { PATIENT_NAV } from "@/components/shell/nav-config";

/** Patient shell: phone-width column with the bottom nav. */
export default function PatientLayout({ children }: LayoutProps<"/app">) {
  return (
    <div className="mx-auto flex min-h-dvh max-w-md flex-col pb-24">
      {children}
      <BottomNav items={PATIENT_NAV} />
    </div>
  );
}
