import { getTranslations } from "next-intl/server";
import { Suspense } from "react";
import { AuthFrame } from "@/components/site/auth-frame";
import { VerifyForm } from "@/features/account/verify-form";

export async function generateMetadata() {
  return { title: (await getTranslations("verify"))("title") };
}

export default function VerifyPage() {
  return (
    <AuthFrame>
      <Suspense>
        <VerifyForm />
      </Suspense>
    </AuthFrame>
  );
}
