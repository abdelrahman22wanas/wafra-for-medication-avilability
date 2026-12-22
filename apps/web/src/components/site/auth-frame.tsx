import { useTranslations } from "next-intl";
import { CoastMap } from "./coast-map";
import { PublicHeader } from "./site-header";

/** Sign-in pages: the form first, the coast beside it on wide screens. */
export function AuthFrame({ children }: { children: React.ReactNode }) {
  const t = useTranslations("meta");
  return (
    <div className="flex min-h-dvh flex-col">
      <PublicHeader />
      <div className="grid flex-1 lg:grid-cols-2">
        <main className="mx-auto flex w-full max-w-md flex-col px-5 py-8 md:py-16 lg:mx-0 lg:ms-[max(2rem,calc((100vw-72rem)/2+2rem))] lg:max-w-sm lg:px-0">
          {children}
        </main>
        <aside className="flex flex-col bg-sea text-on-sea max-lg:hidden">
          <p className="max-w-lg px-12 pt-16 text-3xl leading-snug font-semibold">{t("description")}</p>
          <CoastMap className="mt-auto h-96" />
        </aside>
      </div>
    </div>
  );
}
