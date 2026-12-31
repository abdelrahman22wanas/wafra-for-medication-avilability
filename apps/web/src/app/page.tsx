import { getTranslations } from "next-intl/server";
import { CoastMap } from "@/components/site/coast-map";
import { HowItWorks } from "@/components/site/how-it-works";
import { SiteFooter } from "@/components/site/site-footer";
import { PublicHeader } from "@/components/site/site-header";
import { StockStory } from "@/components/site/stock-story";
import { Button, ButtonLink, Icon, Input, StatusChip } from "@/components/ui";

export default async function Landing() {
  const t = await getTranslations("landing");
  const ts = await getTranslations("stock");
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
          <CoastMap travel className="h-72 md:h-80" />
        </section>

        <section id="how" aria-labelledby="how-title">
          <HowItWorks />
        </section>

        <section className="bg-surface">
          <StockStory />
        </section>

        <section id="pharmacies" className="mx-auto max-w-[75rem] px-5 py-12 md:px-8 md:py-20">
          <div className="grid scroll-reveal gap-8 rounded-2xl bg-primary-tint p-7 md:p-12 lg:grid-cols-2 lg:items-center lg:gap-16">
            <div>
              <h2 className="type-title">{t("pharmacyTitle")}</h2>
              <p className="mt-3 mb-6 max-w-prose leading-relaxed text-text-2">{t("pharmacyBody")}</p>
              <ButtonLink href="/login?as=pharmacist">{t("runPharmacy")}</ButtonLink>
            </div>
            <ol className="flex flex-col divide-y divide-border rounded-2xl bg-surface px-5 md:px-6">
              <li className="flex items-center gap-4 py-5 font-semibold">
                <Icon name="search" className="text-primary" />
                {t("pharmacyStep1")}
              </li>
              <li className="flex items-start gap-4 py-5 font-semibold">
                <Icon name="check" className="text-primary" />
                <span>
                  {t("pharmacyStep2")}
                  <span className="mt-2.5 flex flex-wrap gap-2">
                    <StatusChip tone="in">{ts("status_IN_STOCK")}</StatusChip>
                    <StatusChip tone="low">{ts("status_LOW")}</StatusChip>
                    <StatusChip tone="out">{ts("status_OUT")}</StatusChip>
                  </span>
                </span>
              </li>
              <li className="flex items-center gap-4 py-5 font-semibold">
                <Icon name="user" className="text-primary" />
                {t("pharmacyStep3")}
              </li>
            </ol>
          </div>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
