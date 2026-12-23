"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { Button, Icon, type IconName, Notice } from "@/components/ui";
import { api, homeFor } from "@/lib/api";
import { useErrorText } from "@/lib/use-error-text";

type Choice = "PATIENT" | "PHARMACIST";

export function RoleForm() {
  const t = useTranslations("role");
  const tc = useTranslations("common");
  const errorText = useErrorText();
  const router = useRouter();
  const params = useSearchParams();
  const [role, setRole] = useState<Choice>(params.get("as") === "pharmacist" ? "PHARMACIST" : "PATIENT");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const options: { value: Choice; icon: IconName; title: string; body: string }[] = [
    { value: "PATIENT", icon: "user", title: t("patient"), body: t("patientBody") },
    { value: "PHARMACIST", icon: "store", title: t("pharmacist"), body: t("pharmacistBody") },
  ];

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
      <fieldset className="flex flex-col gap-3">
        <legend className="sr-only">{t("title")}</legend>
        {options.map((o) => {
          const on = role === o.value;
          return (
            <label
              key={o.value}
              className={`flex cursor-pointer items-start gap-3 rounded-2xl border-2 p-4 transition ${
                on ? "border-primary bg-primary-tint" : "border-border bg-surface"
              }`}
            >
              <input
                type="radio"
                name="role"
                value={o.value}
                checked={on}
                onChange={() => setRole(o.value)}
                className="sr-only"
              />
              <span
                className={`inline-flex size-11 shrink-0 items-center justify-center rounded-xl ${
                  on ? "bg-primary text-on-primary" : "bg-sunken text-text-2"
                }`}
              >
                <Icon name={o.icon} />
              </span>
              <span className="flex-1">
                <span className="block font-semibold">{o.title}</span>
                <span className="mt-0.5 block text-sm text-text-2">{o.body}</span>
              </span>
              {on && <Icon name="check" className="text-primary" />}
            </label>
          );
        })}
      </fieldset>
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
