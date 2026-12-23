import { cache } from "react";
import { notFound } from "next/navigation";
import { getLocale, getTranslations } from "next-intl/server";
import { SiteFooter } from "@/components/site/site-footer";
import { PublicHeader } from "@/components/site/site-header";
import { TopBar } from "@/components/ui";
import { serverApi } from "@/lib/server";

type Policy = { title: string; updated: string; sections: { heading: string; body: string }[] };

/** Read once for the title and the page. */
const getPolicy = cache(async (type: string) =>
  serverApi<Policy>(`/policies/${encodeURIComponent(type)}?lang=${await getLocale()}`),
);

export async function generateMetadata({ params }: PageProps<"/policies/[type]">) {
  return { title: (await getPolicy((await params).type))?.title };
}

export default async function PolicyPage({ params }: PageProps<"/policies/[type]">) {
  const { type } = await params;
  const policy = await getPolicy(type);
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
              <h2 className="type-section">{s.heading}</h2>
              <p className="mt-2 leading-relaxed text-text-2">{s.body}</p>
            </section>
          ))}
        </article>
      </main>
      <SiteFooter />
    </div>
  );
}
