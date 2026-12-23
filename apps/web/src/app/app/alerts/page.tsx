import { AlertsScreen } from "@/features/alerts/alerts-screen";
import { pageTitle } from "@/lib/page-title";

export const generateMetadata = pageTitle("alerts.title");

export default async function AlertsPage({ searchParams }: PageProps<"/app/alerts">) {
  const { follow } = await searchParams;
  return <AlertsScreen follow={typeof follow === "string" ? follow : undefined} />;
}
