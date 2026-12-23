"use client";

import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { ProfileForm } from "./profile-form";

/** The step after the first sign-in. It then goes to the page the person came for. */
export function WelcomeProfile({ name, to }: { name?: string; to: string }) {
  const tc = useTranslations("common");
  const router = useRouter();
  return <ProfileForm name={name} submitLabel={tc("continue")} onSaved={() => router.replace(to)} />;
}
