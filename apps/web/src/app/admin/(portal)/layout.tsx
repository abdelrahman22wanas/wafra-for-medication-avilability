import { redirect } from "next/navigation";
import { AdminSidebar } from "@/components/shell/admin-sidebar";
import type { Me } from "@/lib/api";
import { serverApi } from "@/lib/server";

/** Admin shell: sidebar on the side, wide content area (desktop, 1440 in Figma). */
export default async function AdminLayout({ children }: LayoutProps<"/admin">) {
  const me = await serverApi<Me>("/me");
  if (me?.kind !== "admin") redirect("/admin/login");
  return (
    <div className="flex min-h-dvh flex-col lg:flex-row">
      <AdminSidebar name={me.name} />
      <main className="min-w-0 flex-1 px-4 py-6 lg:px-10 lg:py-8">{children}</main>
    </div>
  );
}
