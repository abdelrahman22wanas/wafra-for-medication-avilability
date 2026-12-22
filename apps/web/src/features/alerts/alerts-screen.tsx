"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useFormatter, useLocale, useTranslations } from "next-intl";
import { useState } from "react";
import { Button, Card, Notice, Spinner, TopBar } from "@/components/ui";
import { api } from "@/lib/api";
import { useErrorText } from "@/lib/use-error-text";

interface Product {
  id: string;
  tradeName: string;
  tradeNameAr: string | null;
}
interface Alert {
  id: string;
  productId: string;
  radiusKm: number;
  product: Product | null;
}
interface News {
  id: string;
  productId: string;
  createdAt: string;
  product: Product | null;
  pharmacyName: string | null;
}

const RADII = [2, 5, 10, 20, 50];
// Used when the phone does not share its position: the middle of El Alamein.
const TOWN = { lat: 30.8231, lng: 28.9536 };

function position(): Promise<{ lat: number; lng: number } | null> {
  return new Promise((done) => {
    if (!navigator.geolocation) return done(null);
    navigator.geolocation.getCurrentPosition(
      (p) => done({ lat: p.coords.latitude, lng: p.coords.longitude }),
      () => done(null),
      { timeout: 8000, maximumAge: 10 * 60 * 1000 },
    );
  });
}

function useName() {
  const ar = useLocale() === "ar";
  return (p: Product | null, fallback = "") => (ar && p?.tradeNameAr) || p?.tradeName || fallback;
}

/** 22.1 to 22.4. Other screens link here with ?follow=<medicine id> to follow a medicine. */
export function AlertsScreen({ follow }: { follow?: string }) {
  const t = useTranslations("alerts");
  const tc = useTranslations("common");
  const format = useFormatter();
  const nameOf = useName();
  const errorText = useErrorText();
  const qc = useQueryClient();
  const alerts = useQuery({ queryKey: ["alerts"], queryFn: () => api<Alert[]>("/alerts") });
  const news = useQuery({ queryKey: ["notifications"], queryFn: () => api<News[]>("/notifications") });
  const onSuccess = () => qc.invalidateQueries({ queryKey: ["alerts"] });
  const edit = useMutation({
    mutationFn: ({ id, radiusKm }: { id: string; radiusKm: number }) => api(`/alerts/${id}`, { method: "PATCH", body: { radiusKm } }),
    onSuccess,
  });
  const remove = useMutation({ mutationFn: (id: string) => api(`/alerts/${id}`, { method: "DELETE" }), onSuccess });
  const failed = edit.error ?? remove.error;
  const following = alerts.data?.some((a) => a.productId === follow);

  return (
    <main className="flex flex-col gap-4 pb-4">
      <TopBar title={t("title")} />
      <div className="flex flex-col gap-4 px-4 md:px-0">
        {follow && alerts.data && !following && <FollowCard productId={follow} />}
        {failed && <Notice type="error">{errorText(failed)}</Notice>}

        <div className="grid gap-x-12 gap-y-6 md:grid-cols-2">
          <section className="flex flex-col gap-3">
            <h2 className="font-semibold md:text-xl">{t("followed")}</h2>
            {alerts.isLoading ? (
              <Loading text={tc("loading")} />
            ) : alerts.isError ? (
              <Notice type="error">
                {errorText(alerts.error)}{" "}
                <button className="underline" onClick={() => alerts.refetch()}>
                  {tc("retry")}
                </button>
              </Notice>
            ) : alerts.data?.length ? (
              alerts.data.map((a) => (
                <Card key={a.id} className="flex flex-col gap-2">
                  <p className="font-semibold">{nameOf(a.product, a.productId)}</p>
                  <div className="flex items-center justify-between gap-2">
                    <RadiusSelect
                      value={edit.isPending && edit.variables.id === a.id ? edit.variables.radiusKm : a.radiusKm}
                      onChange={(radiusKm) => edit.mutate({ id: a.id, radiusKm })}
                    />
                    <Button size="md" variant="ghost" loading={remove.isPending && remove.variables === a.id} onClick={() => remove.mutate(a.id)}>
                      {t("unfollow")}
                    </Button>
                  </div>
                </Card>
              ))
            ) : (
              <Card>
                <p className="py-5 text-center text-sm text-text-2">{t("empty")}</p>
              </Card>
            )}
          </section>
          <section className="flex flex-col gap-3">
            <h2 className="font-semibold md:text-xl">{t("news")}</h2>
            {news.isLoading ? (
              <Loading text={tc("loading")} />
            ) : news.isError ? (
              <Notice type="error">
                {errorText(news.error)}{" "}
                <button className="underline" onClick={() => news.refetch()}>
                  {tc("retry")}
                </button>
              </Notice>
            ) : news.data?.length ? (
              news.data.map((n) => (
                <Card key={n.id}>
                  <p>{t("backInStock", { medicine: nameOf(n.product, n.productId), pharmacy: n.pharmacyName ?? "" })}</p>
                  <p className="text-xs text-text-2">
                    {format.dateTime(new Date(n.createdAt), { dateStyle: "medium", timeStyle: "short", timeZone: "Africa/Cairo" })}
                  </p>
                </Card>
              ))
            ) : (
              <p className="text-sm text-text-2">{t("noNews")}</p>
            )}
          </section>
        </div>
      </div>
    </main>
  );
}

function Loading({ text }: { text: string }) {
  return (
    <p className="flex items-center gap-2 text-text-2">
      <Spinner />
      {text}
    </p>
  );
}

function RadiusSelect({ value, onChange }: { value: number; onChange: (km: number) => void }) {
  const t = useTranslations("alerts");
  const options = RADII.includes(value) ? RADII : [...RADII, value].sort((a, b) => a - b);
  return (
    <label className="flex items-center gap-2 text-sm text-text-2">
      {t("radius")}
      <select value={value} onChange={(e) => onChange(Number(e.target.value))} className="h-11 rounded-xl border border-border bg-surface px-3 text-text">
        {options.map((km) => (
          <option key={km} value={km}>
            {t("km", { km })}
          </option>
        ))}
      </select>
    </label>
  );
}

function FollowCard({ productId }: { productId: string }) {
  const t = useTranslations("alerts");
  const errorText = useErrorText();
  const nameOf = useName();
  const qc = useQueryClient();
  const [radiusKm, setRadiusKm] = useState(5);
  const product = useQuery({
    queryKey: ["alerts", "medicine", productId],
    queryFn: () => api<Product>(`/alerts/medicine/${encodeURIComponent(productId)}`),
  });
  const create = useMutation({
    mutationFn: async () => api("/alerts", { body: { productId, radiusKm, ...((await position()) ?? TOWN) } }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["alerts"] }),
  });

  if (product.isError) return <Notice type="error">{errorText(product.error)}</Notice>;
  if (!product.data) return null;
  return (
    <Card className="flex flex-col gap-3 md:max-w-xl">
      <p className="font-semibold">{t("followQuestion", { medicine: nameOf(product.data) })}</p>
      <p className="text-sm text-text-2">{t("locationHint")}</p>
      <RadiusSelect value={radiusKm} onChange={setRadiusKm} />
      {create.isError && <Notice type="error">{errorText(create.error)}</Notice>}
      <Button full loading={create.isPending} onClick={() => create.mutate()}>
        {t("follow")}
      </Button>
    </Card>
  );
}
