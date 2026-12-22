"use client";

import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { Button, Field, Input, Notice } from "@/components/ui";
import { api, ApiError, isOffline } from "@/lib/api";

export function AdminLoginForm() {
  const t = useTranslations("adminLogin");
  const tc = useTranslations("common");
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    setLoading(true);
    setError(null);
    try {
      await api("/admin/auth/login", { body: { email: data.get("email"), password: data.get("password") } });
      router.replace("/admin/approvals");
      router.refresh();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : isOffline() ? tc("offline") : tc("error"));
      setLoading(false);
    }
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-4">
      <Field label={t("email")} htmlFor="email">
        <Input id="email" name="email" type="email" autoComplete="username" dir="ltr" className="text-start" required />
      </Field>
      <Field label={t("password")} htmlFor="password">
        <Input id="password" name="password" type="password" autoComplete="current-password" dir="ltr" className="text-start" required />
      </Field>
      {error && <Notice type="error">{error}</Notice>}
      <Button type="submit" full loading={loading}>
        {t("submit")}
      </Button>
    </form>
  );
}
