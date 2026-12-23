"use client";

import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { startTransition } from "react";
import { Button, IconTile } from "@/components/ui";

/** Shown instead of a page that failed to load. "Try again" asks the server for the page again. */
export default function PageError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  const t = useTranslations("common");
  const router = useRouter();
  const retry = () =>
    startTransition(() => {
      router.refresh();
      reset();
    });
  return (
    <div role="alert" className="flex flex-1 flex-col items-center justify-center gap-4 px-6 py-24 text-center">
      <IconTile name="alert" size={56} />
      <h1 className="text-xl font-semibold">{t("pageError")}</h1>
      <p className="max-w-xs text-sm text-text-2">{t("pageErrorHint")}</p>
      <Button size="md" onClick={retry}>
        {t("retry")}
      </Button>
      {error.digest && (
        <p className="text-sm text-muted">
          {t("errorCode")} <bdi dir="ltr">{error.digest}</bdi>
        </p>
      )}
    </div>
  );
}
