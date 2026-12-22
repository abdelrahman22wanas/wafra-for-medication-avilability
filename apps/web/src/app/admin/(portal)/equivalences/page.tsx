import { getTranslations } from "next-intl/server";
import { EquivalenceReview } from "@/features/catalogue/equivalence-review";

export async function generateMetadata() {
  return { title: (await getTranslations("equivalences"))("title") };
}

export default async function EquivalencesPage() {
  const t = await getTranslations("equivalences");
  return (
    <div className="flex flex-col gap-6">
      <header>
        <h1 className="text-3xl font-bold">{t("title")}</h1>
        <p className="mt-1 max-w-3xl text-text-2">{t("body")}</p>
      </header>
      <EquivalenceReview />
    </div>
  );
}
