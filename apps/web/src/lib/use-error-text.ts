"use client";

import { useTranslations } from "next-intl";
import { ApiError, isOffline } from "./api";

/** One message for any failed request: the API's own text, "you're offline", or a general error. */
export function useErrorText() {
  const t = useTranslations("common");
  return (error: unknown) => (error instanceof ApiError ? error.message : isOffline() ? t("offline") : t("error"));
}
