"use client";

import { useTranslations } from "next-intl";
import { ApiError, isOffline } from "./api";

/**
 * One message for any failed request, in the reader's language. The API's own text is English,
 * so its code picks the message; a code without one falls back to its status.
 */
export function useErrorText() {
  const t = useTranslations("common");
  const te = useTranslations("errors");
  return (error: unknown) => {
    if (!(error instanceof ApiError)) return isOffline() ? t("offline") : t("error");
    if (te.has(error.code)) return te(error.code);
    const byStatus = `status_${error.status}`;
    return te.has(byStatus) ? te(byStatus) : t("error");
  };
}
