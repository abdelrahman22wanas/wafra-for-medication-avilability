import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { Suspense } from "react";
import { AuthFrame } from "@/components/site/auth-frame";
import { LoginForm } from "@/features/account/login-form";

export async function generateMetadata() {
  return { title: (await getTranslations("login"))("title") };
}

export default async function LoginPage() {
  const t = await getTranslations("login");
  return (
    <AuthFrame>
      <div>
        <h1 className="text-3xl font-semibold">{t("title")}</h1>
        <p className="mt-2 text-[15px] text-text-2">{t("body")}</p>
      </div>
      <Suspense>
        <LoginForm />
      </Suspense>
      <p className="mt-8 text-sm leading-relaxed text-muted">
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
    </AuthFrame>
  );
}
