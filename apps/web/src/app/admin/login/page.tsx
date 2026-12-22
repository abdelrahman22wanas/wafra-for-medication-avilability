import { getTranslations } from "next-intl/server";
import { ButtonLink, Icon } from "@/components/ui";
import { AdminLoginForm } from "@/features/account/admin-login-form";
import { LanguageToggle } from "@/features/account/language-toggle";
import { ThemeToggle } from "@/features/account/theme-toggle";

export async function generateMetadata() {
  return { title: (await getTranslations("adminLogin"))("title") };
}

export default async function AdminLogin() {
  const t = await getTranslations("adminLogin");
  const tn = await getTranslations("nav");
  return (
    <main className="flex min-h-dvh">
      <section className="hidden flex-1 flex-col justify-center gap-5 bg-sea px-20 text-on-sea lg:flex">
        <span className="inline-flex size-16 items-center justify-center rounded-2xl bg-on-sea text-sea">
          <Icon name="shield" size={32} />
        </span>
        <h1 className="type-title">{tn("portal")}</h1>
        <p className="max-w-lg text-lg opacity-85">{t("hero")}</p>
      </section>
      <section className="flex w-full flex-col justify-center gap-6 px-8 py-10 lg:w-[560px] lg:px-20">
        <div className="flex items-center justify-end">
          <ThemeToggle />
          <LanguageToggle />
        </div>
        <div>
          <h2 className="text-2xl font-bold">{t("title")}</h2>
          <p className="mt-2 text-sm text-text-2">{t("body")}</p>
        </div>
        <AdminLoginForm />
        <ButtonLink href="/" variant="ghost" full>
          {t("backToWafra")}
        </ButtonLink>
      </section>
    </main>
  );
}
