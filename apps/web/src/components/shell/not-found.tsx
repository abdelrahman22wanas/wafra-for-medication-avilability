import { getTranslations } from "next-intl/server";
import { ButtonLink, IconTile } from "@/components/ui";

/** Shown by the catch-all route of each area, inside that area's own frame. */
export async function PageNotFound({ home }: { home: string }) {
  const t = await getTranslations("common");
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-4 px-6 py-24 text-center">
      <IconTile name="search" size={56} />
      <h1 className="text-xl font-semibold">{t("notFound")}</h1>
      <p className="max-w-xs text-sm text-text-2">{t("notFoundHint")}</p>
      <ButtonLink href={home} size="md">
        {t("goHome")}
      </ButtonLink>
    </div>
  );
}
