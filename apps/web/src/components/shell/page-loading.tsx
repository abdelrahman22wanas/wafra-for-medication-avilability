import { useTranslations } from "next-intl";
import { Spinner } from "@/components/ui";

/** Shown at once while the next page is on its way. */
export default function PageLoading() {
  const t = useTranslations("common");
  return (
    <p role="status" className="flex flex-1 items-center justify-center gap-2 py-24 text-text-2">
      <Spinner />
      {t("loading")}
    </p>
  );
}
