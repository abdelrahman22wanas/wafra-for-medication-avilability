"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useFormatter, useTranslations } from "next-intl";
import { useState } from "react";
import { Button, Card, type ChipTone, Field, Icon, Input, Notice, Spinner, StatusChip } from "@/components/ui";
import { api, type PharmacyStatus } from "@/lib/api";
import { useErrorText } from "@/lib/use-error-text";

interface AdminPharmacy {
  id: string;
  name: string;
  licenseNumber: string;
  phone: string;
  address: string;
  district: string;
  latitude: number;
  longitude: number;
  status: PharmacyStatus;
  licenseFileName: string | null;
  createdAt: string;
  updatedAt: string;
  owner: { name: string | null; phone: string };
  decisions: { decision: string; reason: string | null; createdAt: string; admin: { name: string } }[];
  officialMatches: { id: string; name: string; address: string }[];
}

const TONE: Record<PharmacyStatus, ChipTone> = { PENDING: "nc", APPROVED: "in", REJECTED: "out", SUSPENDED: "low" };
const LABEL = { PENDING: "waiting", APPROVED: "approved", REJECTED: "rejected", SUSPENDED: "suspended" } as const;

/** UC12 admin side: the queue on the left, the selected request on the right. */
export function ApprovalsBoard() {
  const t = useTranslations("approvals");
  const tc = useTranslations("common");
  const errorText = useErrorText();
  const format = useFormatter();
  const qc = useQueryClient();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [reason, setReason] = useState("");
  const [message, setMessage] = useState<{ type: "info" | "error"; text: string } | null>(null);

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ["admin", "pharmacies"],
    queryFn: () => api<AdminPharmacy[]>("/admin/pharmacies"),
  });

  const rows = [...(data ?? [])].sort(
    (a, b) => Number(b.status === "PENDING") - Number(a.status === "PENDING") || +new Date(b.updatedAt) - +new Date(a.updatedAt),
  );
  const waiting = rows.filter((r) => r.status === "PENDING");
  const selected = rows.find((r) => r.id === selectedId) ?? waiting[0] ?? null;

  const decide = useMutation({
    mutationFn: ({ id, action }: { id: string; action: "approve" | "reject" }) =>
      api(`/admin/pharmacies/${id}/${action}`, action === "reject" ? { body: { reason } } : { method: "POST" }),
    onSuccess: () => {
      setReason("");
      setMessage({ type: "info", text: t("done") });
      return qc.invalidateQueries({ queryKey: ["admin", "pharmacies"] });
    },
    onError: (err) => setMessage({ type: "error", text: errorText(err) }),
  });

  const count = (s: PharmacyStatus) => rows.filter((r) => r.status === s).length;
  const date = (d: string) => format.dateTime(new Date(d), { dateStyle: "medium" });

  if (isLoading) {
    return (
      <div className="flex items-center gap-2 text-text-2">
        <Spinner /> {tc("loading")}
      </div>
    );
  }
  if (isError) {
    return (
      <Notice type="error">
        {errorText(error)}{" "}
        <button className="font-semibold underline" onClick={() => refetch()}>
          {tc("retry")}
        </button>
      </Notice>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="grid grid-cols-3 gap-2 md:gap-4">
        {(["PENDING", "APPROVED", "REJECTED"] as const).map((s) => (
          <Card key={s} className="p-5">
            <p className="text-sm text-text-2">{t(LABEL[s])}</p>
            <p className="mt-1 text-3xl font-bold">{count(s)}</p>
          </Card>
        ))}
      </div>

      <div className="flex items-start gap-5 max-lg:flex-col">
        <div className="w-full min-w-0 flex-1 overflow-x-auto rounded-2xl bg-surface">
          <table className="w-full text-sm">
            <thead className="bg-sunken text-start text-text-2">
              <tr>
                <th className="px-5 py-3 text-start font-semibold">{t("pharmacy")}</th>
                <th className="px-5 py-3 text-start font-semibold">{t("license")}</th>
                <th className="px-5 py-3 text-start font-semibold">{t("submitted")}</th>
                <th className="px-5 py-3 text-start font-semibold">{t("status")}</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr
                  key={r.id}
                  onClick={() => {
                    setSelectedId(r.id);
                    setMessage(null);
                  }}
                  aria-selected={selected?.id === r.id}
                  className={`cursor-pointer border-t border-border ${selected?.id === r.id ? "bg-primary-tint" : "hover:bg-sunken/60"}`}
                >
                  <td className="px-5 py-3.5 font-semibold">
                    <button type="button" className="text-start">
                      {r.name}
                    </button>
                  </td>
                  <td className="whitespace-nowrap px-5 py-3.5 font-mono text-text-2" dir="ltr">
                    {r.licenseNumber}
                  </td>
                  <td className="whitespace-nowrap px-5 py-3.5 text-text-2">{date(r.updatedAt)}</td>
                  <td className="px-5 py-3.5">
                    <StatusChip tone={TONE[r.status]}>{t(LABEL[r.status])}</StatusChip>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {waiting.length === 0 && <p className="border-t border-border px-5 py-4 text-sm text-text-2">{t("none")}</p>}
        </div>

        <Card className="w-full shrink-0 p-5 lg:w-[360px] xl:w-[400px]">
          {!selected ? (
            <p className="text-sm text-text-2">{t("pick")}</p>
          ) : (
            <div className="flex flex-col gap-4">
              <div className="flex items-start justify-between gap-3">
                <h2 className="type-section">{selected.name}</h2>
                <StatusChip tone={TONE[selected.status]}>{t(LABEL[selected.status])}</StatusChip>
              </div>
              <dl className="flex flex-col gap-2.5 text-sm">
                {[
                  [t("license"), <span key="l" dir="ltr" className="font-mono">{selected.licenseNumber}</span>],
                  [t("phone"), <bdi key="p" dir="ltr">{selected.phone}</bdi>],
                  [t("owner"), <span key="o">{selected.owner.name && <bdi className="block">{selected.owner.name}</bdi>}<bdi dir="ltr">{selected.owner.phone}</bdi></span>],
                  [t("address"), `${selected.address}, ${selected.district}`],
                  [
                    t("location"),
                    <a
                      key="m"
                      className="font-medium text-primary underline-offset-2 hover:underline"
                      target="_blank"
                      rel="noreferrer"
                      href={`https://www.openstreetmap.org/?mlat=${selected.latitude}&mlon=${selected.longitude}#map=17/${selected.latitude}/${selected.longitude}`}
                    >
                      {t("openMap")}
                    </a>,
                  ],
                ].map(([k, v]) => (
                  <div key={String(k)} className="flex justify-between gap-4">
                    <dt className="text-text-2">{k}</dt>
                    <dd className="text-end font-semibold">{v}</dd>
                  </div>
                ))}
              </dl>

              <LicenseCheck
                matches={selected.officialMatches}
                sharedWith={rows.filter((r) => r.id !== selected.id && r.licenseNumber === selected.licenseNumber).map((r) => r.name)}
              />

              {selected.licenseFileName && (
                <a
                  href={`/api/admin/pharmacies/${selected.id}/license`}
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-center gap-3 rounded-xl bg-sunken px-3.5 py-3 text-sm"
                >
                  <Icon name="file" className="text-primary" />
                  <span className="min-w-0 flex-1 truncate font-semibold">{selected.licenseFileName}</span>
                  <Icon name="download" size={18} className="text-primary" />
                </a>
              )}

              {selected.decisions[0] && (
                <p className="text-xs text-muted">
                  {t("lastDecision", {
                    decision: t(LABEL[selected.decisions[0].decision as PharmacyStatus] ?? "waiting"),
                    name: selected.decisions[0].admin.name,
                    date: date(selected.decisions[0].createdAt),
                  })}
                  {selected.decisions[0].reason ? ` · ${selected.decisions[0].reason}` : ""}
                </p>
              )}

              {(selected.status === "PENDING" || selected.status === "SUSPENDED") && (
                <>
                  {selected.status === "PENDING" && (
                    <Field label={t("reason")} hint={t("reasonHint")} htmlFor="reason">
                      <Input id="reason" value={reason} onChange={(e) => setReason(e.target.value)} />
                    </Field>
                  )}
                  <div className="flex gap-3">
                    {selected.status === "PENDING" && (
                      <Button
                        variant="danger"
                        size="md"
                        full
                        disabled={reason.trim().length < 5}
                        loading={decide.isPending && decide.variables?.action === "reject"}
                        onClick={() => decide.mutate({ id: selected.id, action: "reject" })}
                      >
                        {t("reject")}
                      </Button>
                    )}
                    <Button
                      size="md"
                      full
                      loading={decide.isPending && decide.variables?.action === "approve"}
                      onClick={() => decide.mutate({ id: selected.id, action: "approve" })}
                    >
                      {t("approve")}
                    </Button>
                  </div>
                </>
              )}
              {message && <Notice type={message.type}>{message.text}</Notice>}
              <p className="text-xs text-muted">{t("audit")}</p>
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}

/** Compares the license number with the official Matrouh list. It informs the admin and never decides. */
function LicenseCheck({ matches, sharedWith }: { matches: AdminPharmacy["officialMatches"]; sharedWith: string[] }) {
  const t = useTranslations("approvals");
  return (
    <>
      <Notice type={matches.length ? "info" : "medical"}>
        <p className="font-semibold">{matches.length ? t("listed") : t("notListed")}</p>
        {matches.map((m) => (
          <p key={m.id} className="mt-2">
            <bdi className="block font-semibold">{m.name}</bdi>
            <bdi className="block font-normal">{m.address}</bdi>
          </p>
        ))}
        <p className="mt-2 font-normal">{matches.length ? t("listedHint") : t("notListedHint")}</p>
      </Notice>
      {sharedWith.length > 0 && <Notice type="medical">{t("sharedLicense", { names: sharedWith.join(", ") })}</Notice>}
    </>
  );
}
