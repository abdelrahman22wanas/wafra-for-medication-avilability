"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { Button, Field, Input, Notice } from "@/components/ui";
import { api, ApiError, isOffline } from "@/lib/api";
import { rememberCode } from "./otp-storage";
import { type AccountType, accountTypeOf, RoleChoice } from "./role-choice";

type OtpRequest = { expiresAt: string; resendAfterSeconds: number; devCode?: string };

export function LoginForm() {
  const t = useTranslations("login");
  const tr = useTranslations("role");
  const tv = useTranslations("verify.errors");
  const tc = useTranslations("common");
  const router = useRouter();
  const params = useSearchParams();
  const next = params.get("next");
  // Someone sent here from a pharmacy page is a pharmacist, and from a patient page a patient.
  const [role, setRole] = useState<AccountType | null>(
    accountTypeOf(params.get("as")) ?? (next?.startsWith("/pharmacy") ? "PHARMACIST" : next?.startsWith("/app") ? "PATIENT" : null),
  );
  const [noRole, setNoRole] = useState(false);
  const [phone, setPhone] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setNoRole(!role);
    if (!role) return;
    setError(null);
    setLoading(true);
    try {
      const res = await api<OtpRequest>("/auth/otp/request", { body: { phone } });
      rememberCode(phone, res);
      router.push(`/verify?phone=${encodeURIComponent(phone)}${next ? `&next=${encodeURIComponent(next)}` : ""}&as=${role.toLowerCase()}`);
    } catch (err) {
      if (err instanceof ApiError && err.code === "VALIDATION_FAILED") setError(t("invalidPhone"));
      else if (err instanceof ApiError && tv.has(err.code)) setError(tv(err.code));
      else setError(isOffline() ? tc("offline") : tc("error"));
      setLoading(false);
    }
  }

  return (
    <form onSubmit={submit} className="mt-8 flex flex-col gap-5" noValidate>
      <div>
        <RoleChoice
          legend={<span className="mb-2 block text-sm font-semibold">{tr("title")}</span>}
          value={role}
          onChange={(type) => {
            setRole(type);
            setNoRole(false);
          }}
        />
        {noRole && (
          <p role="alert" className="mt-2 text-sm font-medium text-out">
            {tr("required")}
          </p>
        )}
      </div>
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
