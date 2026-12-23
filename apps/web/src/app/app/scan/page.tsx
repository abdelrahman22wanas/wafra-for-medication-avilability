import { ScanScreen } from "@/features/search/scan-screen";
import { pageTitle } from "@/lib/page-title";

export const generateMetadata = pageTitle("scan.title");

export default function ScanPage() {
  return <ScanScreen />;
}
