import { getTranslations } from "next-intl/server";
import { CatalogueBoard } from "@/features/catalogue/catalogue-board";

export async function generateMetadata() {
  return { title: (await getTranslations("catalogue"))("title") };
}

export default async function CataloguePage() {
  const t = await getTranslations("catalogue");
  return (
    <div className="flex flex-col gap-6">
      <header>
        <h1 className="text-3xl font-bold">{t("title")}</h1>
        <p className="mt-1 max-w-3xl text-text-2">{t("body")}</p>
      </header>
      <CatalogueBoard />
    </div>
  );
}
