"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useFormatter, useTranslations } from "next-intl";
import { useState } from "react";
import { Button, Card, Notice, Spinner, TopBar } from "@/components/ui";
import { api, ApiError, isOffline } from "@/lib/api";

type SavedData = {
  medicines: { id: string; productId: string; createdAt: string }[];
  pharmacies: { id: string; pharmacyId: string; createdAt: string; pharmacy: { id: string; name: string; district: string; status: string } }[];
};

export function SavedItemsScreen() {
  const t = useTranslations("saved");
  const tc = useTranslations("common");
  const format = useFormatter();
  const qc = useQueryClient();
  const [tab, setTab] = useState<"medicines" | "pharmacies">("medicines");
  const query = useQuery({ queryKey: ["saved"], queryFn: () => api<SavedData>("/saved") });
  const remove = useMutation({
    mutationFn: ({ kind, id }: { kind: "medicines" | "pharmacies"; id: string }) =>
      api(`/saved/${kind}`, { method: "DELETE", body: { id } }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["saved"] }),
  });
  if (query.isLoading) return <div className="flex items-center gap-2 p-6 text-text-2"><Spinner />{tc("loading")}</div>;
  if (query.isError) return <div className="p-4"><Notice type="error">{query.error instanceof ApiError ? query.error.message : isOffline() ? tc("offline") : tc("error")} <button className="underline" onClick={() => query.refetch()}>{tc("retry")}</button></Notice></div>;
  const medicines = query.data?.medicines ?? [];
  const pharmacies = query.data?.pharmacies ?? [];
  return (
    <div className="flex flex-col gap-4">
      <TopBar title={t("title")} />
      <div className="flex flex-col gap-4 px-4">
      {remove.isError && <Notice type="error">{remove.error instanceof ApiError ? remove.error.message : isOffline() ? tc("offline") : tc("error")}</Notice>}
      <div className="grid grid-cols-2 gap-2 rounded-xl bg-sunken p-1">
        <button onClick={() => setTab("medicines")} className={`min-h-11 rounded-lg text-sm font-semibold ${tab === "medicines" ? "bg-surface shadow-sm" : "text-text-2"}`}>{t("medicines")} ({medicines.length})</button>
        <button onClick={() => setTab("pharmacies")} className={`min-h-11 rounded-lg text-sm font-semibold ${tab === "pharmacies" ? "bg-surface shadow-sm" : "text-text-2"}`}>{t("pharmacies")} ({pharmacies.length})</button>
      </div>
      {tab === "medicines" ? (
        medicines.length ? medicines.map(item => <Card key={item.id} className="flex items-center justify-between gap-3"><div><p className="font-semibold">{t("medicineId", { id: item.productId })}</p><p className="text-xs text-muted">{format.dateTime(new Date(item.createdAt), { dateStyle: "medium", timeZone: "Africa/Cairo" })}</p></div><Button variant="ghost" size="md" loading={remove.isPending && remove.variables?.id === item.productId} onClick={() => remove.mutate({ kind: "medicines", id: item.productId })}>{t("remove")}</Button></Card>) : <Card><p className="py-5 text-center text-sm text-text-2">{t("emptyMedicines")}</p></Card>
      ) : (
        pharmacies.length ? pharmacies.map(item => <Card key={item.id} className="flex items-center justify-between gap-3"><div className="min-w-0"><p className="font-semibold">{item.pharmacy.name}</p><p className="text-xs text-text-2">{item.pharmacy.district}</p></div><Button variant="ghost" size="md" loading={remove.isPending && remove.variables?.id === item.pharmacyId} onClick={() => remove.mutate({ kind: "pharmacies", id: item.pharmacyId })}>{t("remove")}</Button></Card>) : <Card><p className="py-5 text-center text-sm text-text-2">{t("emptyPharmacies")}</p></Card>
      )}
    </div>
    </div>
  );
}
