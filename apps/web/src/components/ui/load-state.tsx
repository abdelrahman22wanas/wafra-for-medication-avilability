"use client";

import type { UseQueryResult } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { useErrorText } from "@/lib/use-error-text";
import { Notice, Spinner } from ".";

/** "Loading…" or the error with "Try again". Shows nothing once the data is there. */
export function LoadState({ query }: { query: Pick<UseQueryResult, "isLoading" | "error" | "refetch"> }) {
  const t = useTranslations("common");
  const errorText = useErrorText();
  if (query.isLoading) {
    return (
      <p className="flex items-center gap-2 text-text-2">
        <Spinner />
        {t("loading")}
      </p>
    );
  }
  if (!query.error) return null;
  return (
    <Notice type="error">
      {errorText(query.error)}{" "}
      <button className="underline" onClick={() => query.refetch()}>
        {t("retry")}
      </button>
    </Notice>
  );
}
