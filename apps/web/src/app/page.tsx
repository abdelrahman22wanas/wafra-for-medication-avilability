import { getTranslations } from "next-intl/server";
import { CoastMap } from "@/components/site/coast-map";
import { SiteFooter } from "@/components/site/site-footer";
import { PublicHeader } from "@/components/site/site-header";
import { ButtonLink, Icon, StatusChip } from "@/components/ui";

export default async function Landing() {
  const t = await getTranslations("landing");
  const ts = await getTranslations("stock");
  const facts = ["confirmed", "ranked", "corrected"] as const;
  return (
    <div className="flex min-h-dvh flex-col">
      <PublicHeader links />
      <main className="flex-1">
        {/* The hero is the sea; the coast below it is where the page's land begins. */}
        <section className="bg-sea text-on-sea">
          <div className="mx-auto max-w-6xl px-5 pt-12 md:px-8 md:pt-20">
            <h1 className="max-w-4xl text-4xl leading-[1.12] font-semibold text-balance md:text-6xl ltr:tracking-tight rtl:leading-[1.35]">{t("headline")}</h1>
            <p className="mt-5 max-w-2xl text-lg leading-relaxed opacity-90">{t("body")}</p>
            <form action="/app/search" role="search" className="mt-8 flex max-w-2xl gap-2 rounded-2xl bg-surface p-2 text-text max-sm:flex-col">
              <input
                name="q"
                type="search"
                required
                maxLength={80}
                aria-label={t("searchLabel")}
                placeholder={t("searchLabel")}
                className="h-12 min-w-0 rounded-xl bg-transparent sm:flex-1 px-4 text-base placeholder:text-muted"
              />
              <button className="inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-primary px-6 font-semibold text-on-primary hover:bg-primary-hover">
                <Icon name="search" size={18} />
                {t("findMedicine")}
              </button>
            </form>
            <p className="mt-3 text-sm opacity-80">{t("searchNote")}</p>
          </div>
          <CoastMap className="mt-4 h-72 md:h-96" />
        </section>

        <section id="how" className="mx-auto grid max-w-6xl gap-10 px-5 pt-6 pb-16 md:px-8 md:pt-8 md:pb-24 lg:grid-cols-[2fr_3fr]">
          <h2 className="max-w-sm text-3xl leading-tight font-semibold text-balance md:text-4xl rtl:leading-snug">{t("howTitle")}</h2>
          <dl className="divide-y divide-border border-y border-border">
            {facts.map((k) => (
              <div key={k} className="py-7">
                <dt className="text-xl font-semibold">{t(`${k}Title`)}</dt>
                <dd className="mt-2 max-w-prose leading-relaxed text-text-2">{t(`${k}Body`)}</dd>
                {k === "confirmed" && (
                  <dd className="mt-4 flex flex-wrap gap-2">
                    <StatusChip tone="in">{ts("status_IN_STOCK")}</StatusChip>
                    <StatusChip tone="low">{ts("status_LOW")}</StatusChip>
                    <StatusChip tone="out">{ts("status_OUT")}</StatusChip>
                  </dd>
                )}
              </div>
            ))}
          </dl>
        </section>

        <section id="pharmacies" className="bg-primary-tint">
          <div className="mx-auto flex max-w-6xl flex-col gap-8 px-5 py-16 md:px-8 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <h2 className="text-3xl font-semibold rtl:leading-snug">{t("pharmacyTitle")}</h2>
              <p className="mt-3 max-w-prose leading-relaxed text-text-2">{t("pharmacyBody")}</p>
            </div>
            <ButtonLink href="/login?as=pharmacist" className="shrink-0 sm:self-start lg:self-auto">
              {t("runPharmacy")}
            </ButtonLink>
          </div>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
