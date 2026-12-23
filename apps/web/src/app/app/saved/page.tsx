import { SavedItemsScreen } from "@/features/saved-items/saved-items-screen";
import { pageTitle } from "@/lib/page-title";

export const generateMetadata = pageTitle("saved.title");

export default function SavedPage() { return <SavedItemsScreen />; }
