import { requireProfile } from "@/lib/server";

export default async function PharmacyLayout({ children }: LayoutProps<"/pharmacy">) {
  await requireProfile();
  return children;
}
