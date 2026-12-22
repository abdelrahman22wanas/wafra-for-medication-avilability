import { redirect } from "next/navigation";
import { getFormatter, getTranslations } from "next-intl/server";
import { ButtonLink, Icon, type IconName } from "@/components/ui";
import { LanguageToggle } from "@/features/account/language-toggle";
import { LogoutButton } from "@/features/account/logout-button";
import { serverApi } from "@/lib/server";

type Status = {
  status: "NONE" | "PENDING" | "APPROVED" | "REJECTED" | "SUSPENDED";
  pharmacy: { name: string; createdAt: string; updatedAt: string } | null;
  lastDecision: { decision: string; reason: string | null; createdAt: string } | null;
};

export async function generateMetadata() {
  return { title: (await getTranslations("pending"))("title") };
}

/** UC12: what a pharmacist sees until the health authority approves the pharmacy. */
export default async function PendingPage() {
  const s = await serverApi<Status>("/pharmacies/me/status");
  if (!s) redirect("/login");
  if (s.status === "NONE") redirect("/pharmacy/register");
  if (s.status === "APPROVED") redirect("/pharmacy");
  const t = await getTranslations("pending");
  const format = await getFormatter();

  const view = {
    PENDING: { icon: "clock" as IconName, tone: "bg-nc-bg text-nc", title: t("title"), body: t("body") },
    REJECTED: {
      icon: "x" as IconName,
      tone: "bg-out-bg text-out",
      title: t("rejectedTitle"),
      body: t("rejectedBody", { reason: s.lastDecision?.reason ?? "—" }),
    },
    SUSPENDED: { icon: "alert" as IconName, tone: "bg-low-bg text-low", title: t("suspendedTitle"), body: t("suspendedBody") },
  }[s.status];

  const submitted = s.pharmacy?.updatedAt ?? s.pharmacy?.createdAt;
  const steps: { label: string; detail: string; state: "done" | "now" | "next" }[] = [
    { label: t("submitted"), detail: submitted ? format.dateTime(new Date(submitted), { dateStyle: "medium", timeStyle: "short" }) : "", state: "done" },
    { label: t("check"), detail: t("inProgress"), state: s.status === "PENDING" ? "now" : "done" },
    { label: t("live"), detail: t("liveBody"), state: "next" },
  ];

  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col items-center px-5 pb-8 pt-6 text-center">
      <div className="flex w-full justify-end">
        <LanguageToggle saveToAccount />
      </div>
      <span className={`mt-10 inline-flex size-22 items-center justify-center rounded-full ${view.tone}`}>
        <Icon name={view.icon} size={40} />
      </span>
      <h1 className="mt-6 text-2xl font-bold">{view.title}</h1>
      {s.pharmacy && <p className="mt-1 font-medium text-text-2">{s.pharmacy.name}</p>}
      <p className="mt-3 max-w-sm leading-relaxed text-text-2">{view.body}</p>

      {s.status === "PENDING" && (
        <ol className="mt-8 flex w-full flex-col gap-4 rounded-2xl border border-border bg-surface p-4 text-start">
          {steps.map((st) => (
            <li key={st.label} className="flex items-center gap-3">
              <span
                className={`inline-flex size-7 items-center justify-center rounded-full ${
                  st.state === "done" ? "bg-primary text-on-primary" : st.state === "now" ? "bg-nc-bg text-nc" : "bg-sunken text-muted"
                }`}
              >
                <Icon name={st.state === "done" ? "check" : st.state === "now" ? "clock" : "store"} size={16} />
              </span>
              <span>
                <span className={`block font-semibold ${st.state === "next" ? "text-muted" : ""}`}>{st.label}</span>
                <span className="block text-sm text-text-2">{st.detail}</span>
              </span>
            </li>
          ))}
        </ol>
      )}

      <div className="mt-auto flex w-full flex-col gap-3 pt-10">
        {s.status === "REJECTED" ? (
          <ButtonLink href="/pharmacy/register" full>
            {t("fix")}
          </ButtonLink>
        ) : (
          <ButtonLink href="/pharmacy/pending" variant="secondary" full>
            <Icon name="refresh" size={18} />
            {t("refresh")}
          </ButtonLink>
        )}
        <LogoutButton />
      </div>
    </main>
  );
}
