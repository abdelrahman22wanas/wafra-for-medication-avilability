import { StockScreen } from "@/features/stock/stock-screen";
import { pageTitle } from "@/lib/page-title";

export const generateMetadata = pageTitle("stock.title");

export default function StockPage() {
  return <StockScreen />;
}
