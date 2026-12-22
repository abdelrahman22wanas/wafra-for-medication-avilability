"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { Button, Field, Input, Notice } from "@/components/ui";
import { api, ApiError, isOffline } from "@/lib/api";
import { rememberCode } from "./otp-storage";

type OtpRequest = { expiresAt: string; resendAfterSeconds: number; devCode?: string };

export function LoginForm() {
  const t = useTranslations("login");
  const tv = useTranslations("verify.errors");
  const tc = useTranslations("common");
  const router = useRouter();
  const params = useSearchParams();
  const [phone, setPhone] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await api<OtpRequest>("/auth/otp/request", { body: { phone } });
      rememberCode(phone, res);
      const next = params.get("next");
      const as = params.get("as");
      router.push(`/verify?phone=${encodeURIComponent(phone)}${next ? `&next=${encodeURIComponent(next)}` : ""}${as ? `&as=${as}` : ""}`);
    } catch (err) {
      if (err instanceof ApiError && err.code === "VALIDATION_FAILED") setError(t("invalidPhone"));
      else if (err instanceof ApiError && tv.has(err.code)) setError(tv(err.code));
      else setError(isOffline() ? tc("offline") : tc("error"));
      setLoading(false);
    }
  }

  return (
    <form onSubmit={submit} className="mt-8 flex flex-col gap-4" noValidate>
      <Field label={t("phoneLabel")} htmlFor="phone" error={error ?? undefined}>
        <Input
          id="phone"
          type="tel"
          inputMode="tel"
          autoComplete="tel"
          dir="ltr"
          placeholder={t("phonePlaceholder")}
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          invalid={!!error}
          required
          className="text-start"
        />
      </Field>
      {error === null && params.get("expired") && <Notice type="info">{tv("CODE_EXPIRED")}</Notice>}
      <Button type="submit" full loading={loading} disabled={phone.replace(/\D/g, "").length < 10}>
        {t("sendCode")}
      </Button>
    </form>
  );
}
