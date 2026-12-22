import type { IconName } from "@/components/ui/icon";

/** One place for every shell's navigation. Owners: add your screen here in a small PR. */
export interface NavItem {
  href: string;
  label: "home" | "saved" | "alerts" | "orders" | "settings" | "stock" | "reports" | "hours" | "approvals" | "directory" | "catalogue" | "equivalences" | "insights";
  icon: IconName;
  owner: string;
}

export const PATIENT_NAV: NavItem[] = [
  { href: "/app", label: "home", icon: "home", owner: "M2 Ahmed Dewidar" },
  { href: "/app/saved", label: "saved", icon: "heart", owner: "M6 Fatma Wahby" },
  { href: "/app/alerts", label: "alerts", icon: "bell", owner: "M5 Mostafa Ahmed" },
  { href: "/app/orders", label: "orders", icon: "receipt", owner: "M4 Ahmed Gebreil" },
  { href: "/app/settings", label: "settings", icon: "settings", owner: "M1 Abdelrahman Wanas" },
];

export const PHARMACY_NAV: NavItem[] = [
  { href: "/pharmacy/stock", label: "stock", icon: "package", owner: "M5 Mostafa Ahmed" },
  { href: "/pharmacy/reports", label: "reports", icon: "inbox", owner: "M6 Fatma Wahby" },
  { href: "/pharmacy/hours", label: "hours", icon: "clock", owner: "M5 Mostafa Ahmed" },
  { href: "/pharmacy/orders", label: "orders", icon: "receipt", owner: "M4 Ahmed Gebreil" },
  { href: "/pharmacy/settings", label: "settings", icon: "settings", owner: "M1 Abdelrahman Wanas" },
];

export const ADMIN_NAV: NavItem[] = [
  { href: "/admin/approvals", label: "approvals", icon: "shield", owner: "M1 Abdelrahman Wanas" },
  { href: "/admin/directory", label: "directory", icon: "store", owner: "M3 Abdelrahman Ezz" },
  { href: "/admin/catalogue", label: "catalogue", icon: "database", owner: "M3 Abdelrahman Ezz" },
  { href: "/admin/equivalences", label: "equivalences", icon: "compare", owner: "M3 Abdelrahman Ezz" },
  { href: "/admin/insights", label: "insights", icon: "chart", owner: "M6 Fatma Wahby" },
];

export function ownerOf(pathname: string): NavItem | undefined {
  return [...PATIENT_NAV, ...PHARMACY_NAV, ...ADMIN_NAV]
    .filter((i) => pathname === i.href || pathname.startsWith(i.href + "/"))
    .sort((a, b) => b.href.length - a.href.length)[0];
}
