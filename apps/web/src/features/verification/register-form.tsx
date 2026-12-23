"use client";

import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useRef, useState } from "react";
import { Button, Field, Icon, Input, Notice } from "@/components/ui";
import { api, ApiError } from "@/lib/api";
import { useErrorText } from "@/lib/use-error-text";
import type { LatLng } from "./location-map";

const LocationMap = dynamic(() => import("./location-map"), {
  ssr: false,
  loading: () => <div className="h-56 w-full animate-pulse rounded-xl bg-sunken" />,
});

const EL_ALAMEIN: LatLng = { lat: 30.8262, lng: 28.9547 };
const MAX_BYTES = 3 * 1024 * 1024;

export interface RegisterDefaults {
  name: string;
  licenseNumber: string;
  phone: string;
  address: string;
  district: string;
  latitude: number;
  longitude: number;
}

export function RegisterForm({ defaults, rejectedReason }: { defaults?: RegisterDefaults; rejectedReason?: string }) {
  const t = useTranslations("register");
  const errorText = useErrorText();
  const router = useRouter();
  const fileInput = useRef<HTMLInputElement>(null);
  const [pos, setPos] = useState<LatLng>(
    defaults ? { lat: defaults.latitude, lng: defaults.longitude } : EL_ALAMEIN,
  );
  const [file, setFile] = useState<File | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [locating, setLocating] = useState(false);

  function locate() {
    if (!navigator.geolocation) return;
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (p) => {
        setPos({ lat: p.coords.latitude, lng: p.coords.longitude });
        setLocating(false);
      },
      () => setLocating(false),
      { enableHighAccuracy: true, timeout: 10_000 },
    );
  }

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setErrors({});
    setFormError(null);
    if (!file) {
      setErrors({ license: t("fileHint") });
      return;
    }
    const form = new FormData(e.currentTarget);
    form.set("latitude", pos.lat.toFixed(6));
    form.set("longitude", pos.lng.toFixed(6));
    form.set("license", file);
    setLoading(true);
    try {
      await api("/pharmacies/register", { form });
      router.replace("/pharmacy/pending");
      router.refresh();
    } catch (err) {
      if (err instanceof ApiError && Array.isArray(err.data.fields)) {
        const fields: Record<string, string> = {};
        for (const f of err.data.fields as { path: string }[]) fields[f.path] = f.path === "phone" ? t("phoneInvalid") : t("fieldInvalid");
        setErrors(fields);
      } else {
        setFormError(errorText(err));
      }
      setLoading(false);
    }
  }

  const text = (name: keyof RegisterDefaults, label: string, extra: React.InputHTMLAttributes<HTMLInputElement> = {}, hint?: string) => (
    <Field label={label} htmlFor={name} error={errors[name]} hint={hint}>
      <Input id={name} name={name} defaultValue={defaults?.[name] as string | undefined} invalid={!!errors[name]} required {...extra} />
    </Field>
  );

  return (
    <form onSubmit={submit} className="flex flex-col gap-4" noValidate>
      {rejectedReason && <Notice type="error">{t("resubmitNotice", { reason: rejectedReason })}</Notice>}
      {text("name", t("name"), { autoComplete: "organization" })}
      {text("licenseNumber", t("license"), { dir: "ltr", className: "text-start font-mono uppercase" }, t("licenseHint"))}
      {text("phone", t("phone"), { type: "tel", inputMode: "tel", dir: "ltr", className: "text-start" })}
      {text("address", t("address"), { autoComplete: "street-address" })}
      {text("district", t("district"))}

      <Field label={t("location")} hint={t("locationHint")} error={errors.latitude ?? errors.longitude}>
        <LocationMap value={pos} onChange={setPos} />
        <div className="flex items-center justify-between gap-3">
          <code dir="ltr" className="font-mono text-xs text-text-2">
            {pos.lat.toFixed(5)}, {pos.lng.toFixed(5)}
          </code>
          <Button type="button" variant="ghost" size="md" onClick={locate} loading={locating}>
            <Icon name="map-pin" size={16} />
            {t("useMyLocation")}
          </Button>
        </div>
      </Field>

      <Field label={t("file")} error={errors.license}>
        <button
          type="button"
          onClick={() => fileInput.current?.click()}
          className="flex items-center gap-3 rounded-xl border border-dashed border-muted bg-sunken px-4 py-3.5 text-start"
        >
          <Icon name={file ? "file" : "upload"} className="text-primary" />
          <span className="min-w-0 flex-1">
            <span className="block truncate font-semibold">{file ? file.name : t("chooseFile")}</span>
            <span className="block text-xs text-muted">
              {file ? `${(file.size / 1024 / 1024).toFixed(1)} MB` : t("fileHint")}
            </span>
          </span>
        </button>
        <input
          ref={fileInput}
          type="file"
          accept="application/pdf,image/jpeg,image/png"
          className="sr-only"
          tabIndex={-1}
          onChange={(e) => {
            const f = e.target.files?.[0] ?? null;
            if (f && f.size > MAX_BYTES) {
              setErrors((x) => ({ ...x, license: t("fileHint") }));
              setFile(null);
            } else {
              setErrors((x) => {
                const rest = { ...x };
                delete rest.license;
                return rest;
              });
              setFile(f);
            }
          }}
        />
      </Field>

      {formError && <Notice type="error">{formError}</Notice>}
      <Button type="submit" full loading={loading} className="mt-2">
        {t("submit")}
      </Button>
    </form>
  );
}
