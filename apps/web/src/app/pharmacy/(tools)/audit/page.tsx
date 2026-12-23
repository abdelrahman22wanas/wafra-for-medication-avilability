import { AuditScreen } from "@/features/stock/audit-screen";
import { pageTitle } from "@/lib/page-title";

export const generateMetadata = pageTitle("stock.auditTitle");

export default function AuditPage() {
  return <AuditScreen />;
}
