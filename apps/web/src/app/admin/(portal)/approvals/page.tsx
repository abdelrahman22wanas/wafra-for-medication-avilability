import { getTranslations } from "next-intl/server";
import { ApprovalsBoard } from "@/features/verification/approvals-board";

export async function generateMetadata() {
  return { title: (await getTranslations("approvals"))("title") };
}

export default async function ApprovalsPage() {
  const t = await getTranslations("approvals");
  return (
    <div className="flex flex-col gap-6">
      <header>
        <h1 className="text-3xl font-bold">{t("title")}</h1>
        <p className="mt-1 text-text-2">{t("body")}</p>
      </header>
      <ApprovalsBoard />
    </div>
  );
}
