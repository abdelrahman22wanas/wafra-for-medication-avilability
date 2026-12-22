import { getTranslations } from "next-intl/server";
import { QualityReport } from "@/features/catalogue/quality-report";

export async function generateMetadata() {
  return { title: (await getTranslations("quality"))("title") };
}

export default async function QualityPage() {
  const t = await getTranslations("quality");
  return (
    <div className="flex flex-col gap-6">
      <header>
        <h1 className="text-3xl font-bold">{t("title")}</h1>
        <p className="mt-1 max-w-3xl text-text-2">{t("body")}</p>
      </header>
      <QualityReport />
    </div>
  );
}
