import { notFound } from "next/navigation";
import { getLocale, getTranslations } from "next-intl/server";
import { SiteFooter } from "@/components/site/site-footer";
import { PublicHeader } from "@/components/site/site-header";
import { TopBar } from "@/components/ui";
import { serverApi } from "@/lib/server";

type Policy = { title: string; updated: string; sections: { heading: string; body: string }[] };

export default async function PolicyPage({ params }: PageProps<"/policies/[type]">) {
  const { type } = await params;
  const locale = await getLocale();
  const policy = await serverApi<Policy>(`/policies/${encodeURIComponent(type)}?lang=${locale}`);
  if (!policy) notFound();
  const t = await getTranslations("policy");
  const tc = await getTranslations("common");

  return (
    <div className="flex min-h-dvh flex-col">
      <PublicHeader />
      <main className="mx-auto w-full max-w-3xl flex-1 pb-16 md:px-8 md:pt-10">
        <TopBar title={policy.title} back="/" backLabel={tc("back")} />
        <article className="px-5 md:px-0">
          <p className="text-sm text-muted">{t("updated", { date: policy.updated })}</p>
          {policy.sections.map((s) => (
            <section key={s.heading} className="mt-6">
              <h2 className="text-lg font-semibold">{s.heading}</h2>
              <p className="mt-2 leading-relaxed text-text-2">{s.body}</p>
            </section>
          ))}
        </article>
      </main>
      <SiteFooter />
    </div>
  );
}
