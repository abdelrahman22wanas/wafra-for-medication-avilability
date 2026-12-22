import { AlertsScreen } from "@/features/alerts/alerts-screen";

export default async function AlertsPage({ searchParams }: PageProps<"/app/alerts">) {
  const { follow } = await searchParams;
  return <AlertsScreen follow={typeof follow === "string" ? follow : undefined} />;
}
