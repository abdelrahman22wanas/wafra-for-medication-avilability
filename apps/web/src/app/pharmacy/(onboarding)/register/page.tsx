import { redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { PublicHeader } from "@/components/site/site-header";
import { TopBar } from "@/components/ui";
import { RegisterForm, type RegisterDefaults } from "@/features/verification/register-form";
import { serverApi } from "@/lib/server";

type Status = {
  status: "NONE" | "PENDING" | "APPROVED" | "REJECTED" | "SUSPENDED";
  pharmacy: RegisterDefaults | null;
  lastDecision: { reason: string | null } | null;
};

export async function generateMetadata() {
  return { title: (await getTranslations("register"))("title") };
}

/** UC12 step 1: a pharmacist registers the pharmacy. A rejected request comes back here, pre-filled. */
export default async function RegisterPharmacy() {
  const s = await serverApi<Status>("/pharmacies/me/status");
  if (!s) redirect("/login");
  if (s.status === "PENDING" || s.status === "SUSPENDED") redirect("/pharmacy/pending");
  if (s.status === "APPROVED") redirect("/pharmacy");
  const t = await getTranslations("register");
  const tc = await getTranslations("common");
  const rejected = s.status === "REJECTED";

  return (
    <>
      <PublicHeader />
      <main className="mx-auto max-w-2xl pb-16 md:px-8 md:pt-10">
        <TopBar title={t("title")} back={rejected ? "/pharmacy/pending" : "/role"} backLabel={tc("back")} />
        <div className="px-4 md:px-0">
          <p className="mb-5 text-sm text-text-2">{t("body")}</p>
          <RegisterForm
            defaults={rejected && s.pharmacy ? s.pharmacy : undefined}
            rejectedReason={rejected ? (s.lastDecision?.reason ?? undefined) : undefined}
          />
        </div>
      </main>
    </>
  );
}
