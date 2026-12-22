import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { ButtonLink, Icon } from "@/components/ui";
import { LanguageToggle } from "@/features/account/language-toggle";

export default async function Landing() {
  const t = await getTranslations("landing");
  const stats = [
    ["15", t("statPharmacies")],
    ["25k", t("statMedicines")],
    ["< 1 s", t("statSearch")],
  ];
  return (
    <main className="relative mx-auto flex min-h-dvh max-w-md flex-col overflow-hidden px-5 pb-8 pt-6">
      {/* Decorative shapes from the Figma landing */}
      <div aria-hidden className="pointer-events-none absolute -end-28 -top-24 size-80 rounded-full bg-primary-tint" />
      <div aria-hidden className="pointer-events-none absolute -end-10 top-28 size-40 rounded-full bg-accent" />

      <div className="relative flex items-center justify-between">
        <span className="inline-flex size-12 items-center justify-center rounded-2xl bg-primary text-on-primary">
          <Icon name="pill" size={24} />
        </span>
        <LanguageToggle />
      </div>

      <div className="relative mt-auto pt-40">
        <p className="text-5xl font-bold tracking-tight text-primary">Wafra</p>
        <p className="mt-1 text-xl font-semibold text-accent" lang="ar">
          وفرة
        </p>
        <h1 className="mt-6 text-2xl font-bold leading-snug">{t("headline")}</h1>
        <p className="mt-3 text-[15px] leading-relaxed text-text-2">{t("body")}</p>

        <dl className="mt-6 grid grid-cols-3 gap-2">
          {stats.map(([value, label]) => (
            <div key={label} className="rounded-xl border border-border bg-surface px-3 py-2.5">
              <dt className="sr-only">{label}</dt>
              <dd className="font-bold text-primary">
                <bdi dir="ltr">{value}</bdi>
              </dd>
              <dd className="text-xs text-text-2">{label}</dd>
            </div>
          ))}
        </dl>

        <div className="mt-6 flex flex-col gap-3">
          <ButtonLink href="/login?as=patient" full>
            {t("findMedicine")}
          </ButtonLink>
          <ButtonLink href="/login?as=pharmacist" variant="secondary" full>
            {t("runPharmacy")}
          </ButtonLink>
        </div>
        <Link
          href="/admin/login"
          className="mx-auto mt-5 flex w-fit items-center gap-1.5 py-2 text-sm text-text-2 hover:text-primary"
        >
          <Icon name="shield" size={16} />
          {t("authorityPortal")}
        </Link>
      </div>
    </main>
  );
}
