import { redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { AuthFrame } from "@/components/site/auth-frame";
import { WelcomeProfile } from "@/features/account/welcome-profile";
import { homeFor, insidePath, type Me } from "@/lib/api";
import { serverApi } from "@/lib/server";

export async function generateMetadata() {
  return { title: (await getTranslations("profile"))("title") };
}

export default async function ProfilePage({ searchParams }: PageProps<"/profile">) {
  const me = await serverApi<Me>("/me");
  if (me?.kind !== "user") redirect("/login");
  const { next } = await searchParams;
  const to = insidePath(typeof next === "string" ? next : null) ?? homeFor(me.role);
  if (me.username) redirect(to);
  const t = await getTranslations("profile");
  return (
    <AuthFrame>
      <h1 className="type-title">{t("title")}</h1>
      <p className="mt-2 mb-8 text-base text-text-2">{t("body")}</p>
      <WelcomeProfile name={me.name ?? undefined} to={to} />
    </AuthFrame>
  );
}
