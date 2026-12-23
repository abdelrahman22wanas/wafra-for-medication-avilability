"use client";

import { useFormatter, useNow, useTranslations } from "next-intl";

/** "Confirmed 5 minutes ago". The exact time is in the tooltip. */
export function ConfirmedAgo({ at, className = "" }: { at: string; className?: string }) {
  const t = useTranslations("reports");
  const format = useFormatter();
  const now = useNow({ updateInterval: 60_000 });
  const time = new Date(at);
  return (
    <p className={`text-xs text-text-2 ${className}`}>
      <time dateTime={at} title={format.dateTime(time, { dateStyle: "medium", timeStyle: "short", timeZone: "Africa/Cairo" })}>
        {/* A phone clock that runs behind must not say "in 2 minutes". */}
        {t("confirmedAt", { time: format.relativeTime(time, time > now ? time : now) })}
      </time>
    </p>
  );
}
