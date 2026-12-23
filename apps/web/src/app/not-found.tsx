import { PageNotFound } from "@/components/shell/not-found";
import { SiteFooter } from "@/components/site/site-footer";
import { PublicHeader } from "@/components/site/site-header";
import { pageTitle } from "@/lib/page-title";

export const generateMetadata = pageTitle("common.notFound");

export default function NotFound() {
  return (
    <div className="flex min-h-dvh flex-col">
      <PublicHeader />
      <main className="flex flex-1 flex-col">
        <PageNotFound home="/" />
      </main>
      <SiteFooter />
    </div>
  );
}
