import { BottomNav } from "@/components/shell/bottom-nav";
import type { NavItem } from "@/components/shell/nav-config";
import { SiteFooter } from "./site-footer";
import { AppHeader } from "./site-header";

/** Signed-in frame: a website header and footer from 768 px up, the tab bar on phones. */
export function AppShell({ items, home, search, children }: { items: NavItem[]; home: string; search?: boolean; children: React.ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col">
      <AppHeader items={items} home={home} search={search} />
      <div className="mx-auto w-full max-w-[75rem] flex-1 pb-24 md:px-8 md:pt-8 md:pb-16">{children}</div>
      <SiteFooter className="max-md:hidden" />
      <BottomNav items={items} />
    </div>
  );
}
