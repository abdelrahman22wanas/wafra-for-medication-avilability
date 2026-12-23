import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { SettingsScreen } from "@/features/account/settings-screen";
import { isTheme, THEME_COOKIE } from "@/i18n/locales";
import type { Me } from "@/lib/api";
import { serverApi } from "@/lib/server";

export async function generateMetadata() {
  return { title: (await getTranslations("settings"))("title") };
}

export default async function PharmacistSettings() {
  const me = await serverApi<Me>("/me");
  if (me?.kind !== "user") redirect("/login");
  const t = await getTranslations("settings");
  const theme = (await cookies()).get(THEME_COOKIE)?.value;
  return <SettingsScreen name={me.name} username={me.username} phone={me.phone} accountLabel={t("pharmacistAccount")} theme={isTheme(theme) ? theme : me.preferences.theme} />;
}
