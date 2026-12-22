import { getTranslations } from "next-intl/server";
import { DirectoryBoard } from "@/features/directory/directory-board";

export async function generateMetadata() {
  return { title: (await getTranslations("adminDirectory"))("title") };
}

export default async function DirectoryPage() {
  const t = await getTranslations("adminDirectory");
  return (
    <div className="flex flex-col gap-6">
      <header>
        <h1 className="text-3xl font-bold">{t("title")}</h1>
        <p className="mt-1 max-w-3xl text-text-2">{t("body")}</p>
      </header>
      <DirectoryBoard />
    </div>
  );
}
