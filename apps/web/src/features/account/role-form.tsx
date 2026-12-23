"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { Button, Notice } from "@/components/ui";
import { api, homeFor } from "@/lib/api";
import { useErrorText } from "@/lib/use-error-text";
import { type AccountType, accountTypeOf, RoleChoice } from "./role-choice";

/** Only for people who signed in without choosing. Sign-in itself asks first. */
export function RoleForm() {
  const t = useTranslations("role");
  const tc = useTranslations("common");
  const errorText = useErrorText();
  const router = useRouter();
  const params = useSearchParams();
  const [role, setRole] = useState<AccountType>(accountTypeOf(params.get("as")) ?? "PATIENT");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      await api("/auth/role", { body: { role } });
      router.replace(homeFor(role));
      router.refresh();
    } catch (err) {
      setError(errorText(err));
      setLoading(false);
    }
  }

  return (
    <form onSubmit={submit} className="mt-8 flex flex-1 flex-col">
      <RoleChoice legend={<span className="sr-only">{t("title")}</span>} value={role} onChange={setRole} />
      {error && (
        <div className="mt-4">
          <Notice type="error">{error}</Notice>
        </div>
      )}
      <Button type="submit" full loading={loading} className="mt-auto">
        {tc("continue")}
      </Button>
    </form>
  );
}
