import { PageNotFound } from "@/components/shell/not-found";
import { pageTitle } from "@/lib/page-title";

export const generateMetadata = pageTitle("common.notFound");

export default function UnknownPage() {
  return <PageNotFound home="/admin/approvals" />;
}
