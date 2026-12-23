import { PatientHome } from "@/features/search/patient-home";
import { pageTitle } from "@/lib/page-title";

export const generateMetadata = pageTitle("search.homeTitle");

export default function PatientHomePage() {
  return <PatientHome />;
}
