import { HoursScreen } from "@/features/opening-hours/hours-screen";
import { pageTitle } from "@/lib/page-title";

export const generateMetadata = pageTitle("hours.title");

export default function HoursPage() {
  return <HoursScreen />;
}
