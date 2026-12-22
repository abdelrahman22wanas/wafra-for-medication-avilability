import { getTranslations } from "next-intl/server";
import { Suspense } from "react";
import { AuthFrame } from "@/components/site/auth-frame";
import { RoleForm } from "@/features/account/role-form";

export async function generateMetadata() {
  return { title: (await getTranslations("role"))("title") };
}

export default async function RolePage() {
  const t = await getTranslations("role");
  return (
    <AuthFrame>
      <h1 className="text-3xl font-semibold">{t("title")}</h1>
      <p className="mt-2 text-[15px] text-text-2">{t("body")}</p>
      <Suspense>
        <RoleForm />
      </Suspense>
    </AuthFrame>
  );
}
