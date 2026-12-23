import { InsightsDashboard } from "@/features/insights/insights-dashboard";
import { pageTitle } from "@/lib/page-title";

export const generateMetadata = pageTitle("insights.title");

export default function InsightsPage() { return <InsightsDashboard />; }
