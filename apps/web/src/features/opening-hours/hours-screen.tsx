"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { Button, Card, Icon, Input, Notice, Spinner, TopBar } from "@/components/ui";
import { api, ApiError } from "@/lib/api";
import { useErrorText } from "@/lib/use-error-text";

interface Period {
  weekday: number;
  opensAt: string;
  closesAt: string;
  isDuty: boolean;
}
type Row = Period & { key: string };

// The week starts on Saturday in Egypt. 0 is Sunday, as in the API.
const WEEK = [6, 0, 1, 2, 3, 4, 5] as const;
const withKeys = (periods: Period[]): Row[] =>
  periods.map(({ weekday, opensAt, closesAt, isDuty }) => ({ weekday, opensAt, closesAt, isDuty, key: crypto.randomUUID() }));

export function HoursScreen() {
  const t = useTranslations("hours");
  const tc = useTranslations("common");
  const errorText = useErrorText();
  // Fresh each time the page opens, and never replaced under the pharmacist while they edit.
  const query = useQuery({
    queryKey: ["hours"],
    queryFn: () => api<Period[]>("/hours"),
    staleTime: Infinity,
    gcTime: 0,
  });

  return (
    <main className="flex flex-col gap-4 pb-4">
      <TopBar title={t("title")} />
      <div className="flex flex-col gap-4 px-4 md:px-0">
        {query.isLoading && (
          <p className="flex items-center gap-2 text-text-2">
            <Spinner />
            {tc("loading")}
          </p>
        )}
        {query.isError && (
          <Notice type="error">
            {errorText(query.error)}{" "}
            <button className="underline" onClick={() => query.refetch()}>
              {tc("retry")}
            </button>
          </Notice>
        )}
        {query.data && <HoursEditor initial={query.data} />}
      </div>
    </main>
  );
}

function HoursEditor({ initial }: { initial: Period[] }) {
  const t = useTranslations("hours");
  const errorText = useErrorText();
  const qc = useQueryClient();
  const [rows, setRows] = useState<Row[]>(() => withKeys(initial));
  const save = useMutation({
    mutationFn: (periods: Period[]) => api<Period[]>("/hours", { method: "PUT", body: { periods } }),
    onSuccess: (saved) => {
      qc.setQueryData(["hours"], saved);
      setRows(withKeys(saved));
    },
  });

  const change = (update: (rows: Row[]) => Row[]) => {
    save.reset();
    setRows(update);
  };
  const edit = (key: string, patch: Partial<Period>) => change((all) => all.map((r) => (r.key === key ? { ...r, ...patch } : r)));
  const incomplete = rows.some((r) => !r.opensAt || !r.closesAt || r.opensAt === r.closesAt);
  const failure = (e: Error) => (e instanceof ApiError && e.code === "INVALID_HOURS" ? t("overlap") : errorText(e));

  return (
    <form
      className="flex flex-col gap-3 md:max-w-4xl"
      onSubmit={(e) => {
        e.preventDefault();
        save.mutate(rows.map(({ weekday, opensAt, closesAt, isDuty }) => ({ weekday, opensAt, closesAt, isDuty })));
      }}
    >
      <p className="text-sm text-text-2">{t("hint")}</p>
      {WEEK.map((weekday) => {
        const day = t(`day_${weekday}`);
        const periods = rows.filter((r) => r.weekday === weekday);
        return (
          <Card key={weekday} className="flex flex-col gap-3 md:flex-row md:gap-8">
            <div className="flex items-center justify-between gap-2 self-start max-md:w-full md:w-60 md:shrink-0">
              <h2 className="font-semibold">{day}</h2>
              <Button
                type="button"
                size="md"
                variant="ghost"
                aria-label={t("addTo", { day })}
                onClick={() => change((all) => [...all, { key: crypto.randomUUID(), weekday, opensAt: "09:00", closesAt: "23:00", isDuty: false }])}
              >
                <Icon name="plus" size={18} />
                {t("add")}
              </Button>
            </div>
            <div className="flex flex-1 flex-col justify-center gap-3">
              {periods.length === 0 && <p className="text-sm text-muted">{t("closed")}</p>}
              {periods.map((r) => (
                <div key={r.key} className="flex flex-col gap-2">
                  <div className="flex items-center gap-2">
                    <Input
                      type="time"
                      required
                      className="min-w-0 !px-2 [&::-webkit-calendar-picker-indicator]:ms-0"
                      value={r.opensAt}
                      aria-label={t("opensOn", { day })}
                      onChange={(e) => edit(r.key, { opensAt: e.target.value })}
                    />
                    <span className="text-sm text-text-2">{t("to")}</span>
                    <Input
                      type="time"
                      required
                      className="min-w-0 !px-2 [&::-webkit-calendar-picker-indicator]:ms-0"
                      value={r.closesAt}
                      aria-label={t("closesOn", { day })}
                      onChange={(e) => edit(r.key, { closesAt: e.target.value })}
                    />
                    <button
                      type="button"
                      aria-label={t("removeFrom", { day })}
                      className="inline-flex size-11 shrink-0 items-center justify-center rounded-full text-out hover:bg-out-bg"
                      onClick={() => change((all) => all.filter((x) => x.key !== r.key))}
                    >
                      <Icon name="trash" size={20} />
                    </button>
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-x-4">
                    <label className="flex min-h-11 items-center gap-2 text-sm">
                      <input type="checkbox" className="size-5 accent-primary" checked={r.isDuty} onChange={(e) => edit(r.key, { isDuty: e.target.checked })} />
                      {t("duty")}
                    </label>
                    {r.opensAt && r.closesAt && r.closesAt < r.opensAt && <span className="text-xs text-text-2">{t("overnight")}</span>}
                  </div>
                  {r.opensAt && r.opensAt === r.closesAt && <p className="text-xs text-out">{t("sameTime")}</p>}
                </div>
              ))}
            </div>
          </Card>
        );
      })}
      {save.isError && <Notice type="error">{failure(save.error)}</Notice>}
      {save.isSuccess && (
        <div role="status">
          <Notice>{t("saved")}</Notice>
        </div>
      )}
      <Button type="submit" full className="md:w-fit" loading={save.isPending} disabled={incomplete}>
        {t("save")}
      </Button>
    </form>
  );
}
