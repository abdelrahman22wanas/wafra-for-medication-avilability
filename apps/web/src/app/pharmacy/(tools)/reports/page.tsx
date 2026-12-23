import { ReportsInbox } from "@/features/reports/reports-inbox";
import { pageTitle } from "@/lib/page-title";

export const generateMetadata = pageTitle("reports.title");

export default function ReportsPage() { return <ReportsInbox />; }
