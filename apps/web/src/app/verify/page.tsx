import { getTranslations } from "next-intl/server";
import { Suspense } from "react";
import { TopBar } from "@/components/ui";
import { VerifyForm } from "@/features/account/verify-form";

export async function generateMetadata() {
  return { title: (await getTranslations("verify"))("title") };
}

export default async function VerifyPage() {
  const tc = await getTranslations("common");
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col pb-8">
      <TopBar title="" back="/login" backLabel={tc("back")} />
      <Suspense>
        <VerifyForm />
      </Suspense>
    </main>
  );
}
