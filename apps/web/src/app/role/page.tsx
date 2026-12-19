import { getTranslations } from "next-intl/server";
import { Suspense } from "react";
import { RoleForm } from "@/features/account/role-form";

export async function generateMetadata() {
  return { title: (await getTranslations("role"))("title") };
}

export default async function RolePage() {
  const t = await getTranslations("role");
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col px-5 pb-8 pt-10">
      <h1 className="text-2xl font-bold">{t("title")}</h1>
      <p className="mt-2 text-[15px] text-text-2">{t("body")}</p>
      <Suspense>
        <RoleForm />
      </Suspense>
    </main>
  );
}
