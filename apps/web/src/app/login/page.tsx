import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { Suspense } from "react";
import { Icon, IconTile } from "@/components/ui";
import { LanguageToggle } from "@/features/account/language-toggle";
import { LoginForm } from "@/features/account/login-form";

export async function generateMetadata() {
  return { title: (await getTranslations("login"))("title") };
}

export default async function LoginPage() {
  const t = await getTranslations("login");
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col px-5 pb-8 pt-6">
      <div className="flex items-center justify-between">
        <Link href="/" aria-label="Wafra" className="inline-flex size-11 items-center justify-center rounded-full hover:bg-sunken">
          <Icon name="chevron-left" size={24} />
        </Link>
        <LanguageToggle />
      </div>
      <div className="mt-8">
        <IconTile name="phone" />
        <h1 className="mt-5 text-2xl font-bold">{t("title")}</h1>
        <p className="mt-2 text-[15px] text-text-2">{t("body")}</p>
      </div>
      <Suspense>
        <LoginForm />
      </Suspense>
      <p className="mt-auto pt-10 text-center text-xs leading-relaxed text-muted">
        {t.rich("legal", {
          terms: (c) => (
            <Link className="underline" href="/policies/terms">
              {c}
            </Link>
          ),
          privacy: (c) => (
            <Link className="underline" href="/policies/privacy">
              {c}
            </Link>
          ),
        })}
      </p>
    </main>
  );
}
