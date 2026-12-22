import { getTranslations } from "next-intl/server";
import { CoastMap } from "@/components/site/coast-map";
import { SiteFooter } from "@/components/site/site-footer";
import { PublicHeader } from "@/components/site/site-header";
import { Button, ButtonLink, Icon, Input, StatusChip } from "@/components/ui";

export default async function Landing() {
  const t = await getTranslations("landing");
  const ts = await getTranslations("stock");
  const facts = ["confirmed", "ranked", "corrected"] as const;
  return (
    <div className="flex min-h-dvh flex-col">
      <PublicHeader links />
      <main className="flex-1">
        {/* Headline and search card on the page colour, then the sea; its land is the page again. */}
        <section>
          <div className="mx-auto grid max-w-[75rem] items-center gap-8 px-5 py-10 md:px-8 md:py-16 lg:grid-cols-[7fr_5fr] lg:gap-14">
            <div>
              <h1 className="type-hero">{t("headline")}</h1>
              <p className="mt-5 max-w-xl text-lg leading-relaxed text-text-2 md:text-xl">{t("body")}</p>
            </div>
            <form action="/app/search" role="search" className="flex flex-col gap-4 rounded-2xl bg-surface p-6 md:p-8">
              <label htmlFor="landing-search" className="type-section">
                {t("searchLabel")}
              </label>
              <Input id="landing-search" name="q" type="search" required maxLength={80} />
              <Button type="submit" full>
                <Icon name="search" size={18} />
                {t("findMedicine")}
              </Button>
              <p className="text-sm text-text-2">{t("searchNote")}</p>
            </form>
          </div>
          <CoastMap className="h-72 md:h-80" />
        </section>

        <section id="how" className="mt-8 bg-surface">
          <div className="mx-auto grid max-w-[75rem] gap-10 px-5 py-12 md:px-8 md:py-20 lg:grid-cols-[2fr_3fr]">
            <h2 className="max-w-sm type-title">{t("howTitle")}</h2>
            <dl className="divide-y divide-border">
              {facts.map((k) => (
                <div key={k} className="py-7 first:pt-0 last:pb-0">
                  <dt className="type-section">{t(`${k}Title`)}</dt>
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
          </div>
        </section>

        <section id="pharmacies" className="mx-auto max-w-[75rem] px-5 py-12 md:px-8 md:py-20">
          <div className="flex flex-col gap-8 rounded-2xl bg-primary-tint p-7 md:p-12 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <h2 className="type-title">{t("pharmacyTitle")}</h2>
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
