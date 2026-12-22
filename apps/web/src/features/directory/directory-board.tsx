"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useFormatter, useTranslations } from "next-intl";
import { useState } from "react";
import { Button, Card, type ChipTone, Field, Input, Notice, StatusChip } from "@/components/ui";
import { LoadState } from "@/components/ui/load-state";
import { api, type PharmacyStatus } from "@/lib/api";
import { useErrorText } from "@/lib/use-error-text";
import { ListedPharmacies } from "./listed-pharmacies";

type Pharmacy = {
  id: string;
  name: string;
  licenseNumber: string;
  phone: string;
  address: string;
  district: string;
  latitude: number;
  longitude: number;
  status: PharmacyStatus;
  owner: { phone: string };
  decisions: { decision: PharmacyStatus; reason: string | null; createdAt: string; admin: { name: string } }[];
};

const TONE: Record<PharmacyStatus, ChipTone> = { PENDING: "nc", APPROVED: "in", REJECTED: "out", SUSPENDED: "low" };
const LABEL = { PENDING: "waiting", APPROVED: "approved", REJECTED: "rejected", SUSPENDED: "suspended" } as const;
const STATUSES = ["ALL", "APPROVED", "SUSPENDED", "PENDING", "REJECTED"] as const;
const FIELDS = ["name", "phone", "address", "district", "latitude", "longitude"] as const;
/** The same limits as pharmacyFields in the API, so the browser names the wrong field in the reader's language. */
const LIMITS: Record<(typeof FIELDS)[number], React.InputHTMLAttributes<HTMLInputElement>> = {
  name: { minLength: 2, maxLength: 80 },
  phone: { type: "tel", pattern: "[+]?[0-9 ]{8,16}" },
  address: { minLength: 5, maxLength: 200 },
  district: { minLength: 2, maxLength: 60 },
  latitude: { type: "number", step: "any", min: 30.3, max: 31.4 },
  longitude: { type: "number", step: "any", min: 27.5, max: 30 },
};

export const tabClass = (on: boolean) => `min-h-11 rounded-lg px-4 text-sm font-semibold ${on ? "bg-surface shadow-sm" : "text-text-2"}`;

/** UC13: pharmacies on Wafra, and the official list next to them. */
export function DirectoryBoard() {
  const t = useTranslations("adminDirectory");
  const [tab, setTab] = useState<"wafra" | "official">("wafra");
  return (
    <div className="flex flex-col gap-6">
      <div className="flex gap-1 self-start rounded-xl bg-sunken p-1">
        {(["wafra", "official"] as const).map((k) => (
          <button key={k} aria-pressed={tab === k} onClick={() => setTab(k)} className={tabClass(tab === k)}>
            {t(k)}
          </button>
        ))}
      </div>
      {tab === "wafra" ? (
        <Registered />
      ) : (
        <>
          <Notice>{t("officialHint")}</Notice>
          <ListedPharmacies />
        </>
      )}
    </div>
  );
}

function Registered() {
  const t = useTranslations("adminDirectory");
  const ta = useTranslations("approvals");
  const [status, setStatus] = useState<(typeof STATUSES)[number]>("ALL");
  const [q, setQ] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const query = useQuery({ queryKey: ["admin", "directory"], queryFn: () => api<Pharmacy[]>("/admin/directory") });
  const text = q.trim().toLowerCase();
  const rows = (query.data ?? []).filter(
    (p) => (status === "ALL" || p.status === status) && (!text || `${p.name} ${p.licenseNumber} ${p.district}`.toLowerCase().includes(text)),
  );
  const selected = rows.find((p) => p.id === selectedId);

  return (
    <>
      <div className="grid gap-3 sm:grid-cols-[1fr_14rem]">
        <Input type="search" aria-label={t("search")} placeholder={t("search")} value={q} onChange={(e) => setQ(e.target.value)} />
        <select
          aria-label={ta("status")}
          value={status}
          onChange={(e) => setStatus(e.target.value as typeof status)}
          className="h-12 rounded-xl border border-border bg-surface px-4 text-[15px]"
        >
          {STATUSES.map((s) => (
            <option key={s} value={s}>
              {s === "ALL" ? t("all") : ta(LABEL[s])}
            </option>
          ))}
        </select>
      </div>
      <LoadState query={query} />
      {query.data && (
        <div className="flex items-start gap-5 max-xl:flex-col">
          <div className="w-full min-w-0 flex-1 overflow-x-auto rounded-2xl border border-border bg-surface">
            <table className="w-full text-sm">
              <thead className="bg-sunken text-text-2">
                <tr>
                  {[ta("pharmacy"), ta("license"), t("district"), ta("status")].map((h) => (
                    <th key={h} className="px-5 py-3 text-start font-semibold">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.map((p) => (
                  <tr key={p.id} onClick={() => setSelectedId(p.id)} aria-selected={p.id === selectedId} className={`cursor-pointer border-t border-border ${p.id === selectedId ? "bg-primary-tint" : "hover:bg-sunken/60"}`}>
                    <td className="px-5 py-3.5 font-semibold">
                      <button type="button" className="text-start">
                        <bdi>{p.name}</bdi>
                      </button>
                    </td>
                    <td className="whitespace-nowrap px-5 py-3.5 text-text-2">
                      <bdi dir="ltr">{p.licenseNumber}</bdi>
                    </td>
                    <td className="px-5 py-3.5 text-text-2">
                      <bdi>{p.district}</bdi>
                    </td>
                    <td className="px-5 py-3.5">
                      <StatusChip tone={TONE[p.status]}>{ta(LABEL[p.status])}</StatusChip>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {rows.length === 0 && <p className="border-t border-border px-5 py-4 text-sm text-text-2">{t("none")}</p>}
          </div>
          <Card className="w-full shrink-0 p-5 xl:w-[380px]">
            {selected ? <Details key={selected.id} p={selected} /> : <p className="text-sm text-text-2">{t("pick")}</p>}
          </Card>
        </div>
      )}
    </>
  );
}

function Details({ p }: { p: Pharmacy }) {
  const t = useTranslations("adminDirectory");
  const ta = useTranslations("approvals");
  const tc = useTranslations("common");
  const format = useFormatter();
  const errorText = useErrorText();
  const qc = useQueryClient();
  const [mode, setMode] = useState<"view" | "edit" | "suspend">("view");
  const [reason, setReason] = useState("");
  const change = useMutation({
    mutationFn: ({ path = "", method = "POST", body }: { path?: string; method?: string; body?: unknown }) => api(`/admin/directory/${p.id}${path}`, { method, body }),
    onSuccess: () => {
      setMode("view");
      setReason("");
      return qc.invalidateQueries({ queryKey: ["admin"] });
    },
  });
  const last = p.decisions[0];

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-start justify-between gap-3">
        <h2 className="text-xl font-bold">
          <bdi>{p.name}</bdi>
        </h2>
        <StatusChip tone={TONE[p.status]}>{ta(LABEL[p.status])}</StatusChip>
      </div>
      {mode === "edit" ? (
        <form
          className="flex flex-col gap-3"
          onSubmit={(e) => {
            e.preventDefault();
            const form = new FormData(e.currentTarget);
            change.mutate({ method: "PATCH", body: Object.fromEntries(FIELDS.map((f) => [f, form.get(f)])) });
          }}
        >
          {FIELDS.map((f) => (
            <Field key={f} label={t(f)} htmlFor={`edit-${f}`}>
              <Input id={`edit-${f}`} name={f} defaultValue={p[f]} required dir={f === "phone" ? "ltr" : "auto"} {...LIMITS[f]} />
            </Field>
          ))}
          <div className="grid grid-cols-2 gap-3">
            <Button type="button" size="md" variant="secondary" onClick={() => setMode("view")}>
              {tc("cancel")}
            </Button>
            <Button type="submit" size="md" loading={change.isPending}>
              {t("save")}
            </Button>
          </div>
        </form>
      ) : (
        <>
          <dl className="flex flex-col gap-2.5 text-sm">
            {(
              [
                [ta("license"), p.licenseNumber],
                [ta("phone"), p.phone],
                [ta("owner"), p.owner.phone],
                [ta("address"), `${p.address}, ${p.district}`],
              ] as const
            ).map(([label, value]) => (
              <div key={label} className="flex justify-between gap-4">
                <dt className="text-text-2">{label}</dt>
                <dd className="text-end font-semibold">
                  <bdi>{value}</bdi>
                </dd>
              </div>
            ))}
          </dl>
          <a
            className="inline-flex min-h-11 items-center self-start text-sm font-semibold text-primary underline-offset-2 hover:underline"
            target="_blank"
            rel="noreferrer"
            href={`https://www.openstreetmap.org/?mlat=${p.latitude}&mlon=${p.longitude}#map=17/${p.latitude}/${p.longitude}`}
          >
            {ta("openMap")}
          </a>
          {last && (
            <div className="rounded-xl bg-sunken px-3.5 py-3 text-sm">
              <p>
                {ta("lastDecision", { decision: ta(LABEL[last.decision]), name: last.admin.name, date: format.dateTime(new Date(last.createdAt), { dateStyle: "medium" }) })}
              </p>
              {last.reason && (
                <p className="mt-1 text-text-2">
                  <bdi>{last.reason}</bdi>
                </p>
              )}
            </div>
          )}
          {mode === "suspend" ? (
            <form
              className="flex flex-col gap-3"
              onSubmit={(e) => {
                e.preventDefault();
                change.mutate({ path: "/suspend", body: { reason } });
              }}
            >
              <Field label={t("reason")} hint={t("suspendHint")} htmlFor="suspend-reason">
                <Input id="suspend-reason" autoFocus required minLength={5} maxLength={500} value={reason} onChange={(e) => setReason(e.target.value)} />
              </Field>
              <div className="grid grid-cols-2 gap-3">
                <Button type="button" size="md" variant="secondary" onClick={() => setMode("view")}>
                  {tc("cancel")}
                </Button>
                <Button type="submit" size="md" variant="danger" disabled={reason.trim().length < 5} loading={change.isPending}>
                  {t("suspend")}
                </Button>
              </div>
            </form>
          ) : (
            <div className="flex flex-wrap gap-3">
              <Button size="md" variant="secondary" onClick={() => setMode("edit")}>
                {t("correct")}
              </Button>
              {p.status === "APPROVED" && (
                <Button size="md" variant="danger" onClick={() => setMode("suspend")}>
                  {t("suspend")}
                </Button>
              )}
              {p.status === "SUSPENDED" && (
                <Button size="md" loading={change.isPending} onClick={() => change.mutate({ path: "/reactivate" })}>
                  {t("reactivate")}
                </Button>
              )}
            </div>
          )}
        </>
      )}
      {change.isSuccess && mode === "view" && <Notice>{ta("done")}</Notice>}
      {change.isError && <Notice type="error">{errorText(change.error)}</Notice>}
    </div>
  );
}
