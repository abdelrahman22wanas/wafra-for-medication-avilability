"use client";

import { useTranslations } from "next-intl";
import { Icon, type IconName } from "@/components/ui";
import type { Role } from "@/lib/api";

export type AccountType = Exclude<Role, "ADMIN">;

/** `?as=pharmacist` in a link picks the account type before the person does. */
export const accountTypeOf = (as: string | null): AccountType | null =>
  as === "pharmacist" ? "PHARMACIST" : as === "patient" ? "PATIENT" : null;

/** Patient or pharmacist, on sign-in and on /role. */
export function RoleChoice({ legend, value, onChange }: { legend: React.ReactNode; value: AccountType | null; onChange: (type: AccountType) => void }) {
  const t = useTranslations("role");
  const options: { value: AccountType; icon: IconName; title: string; body: string }[] = [
    { value: "PATIENT", icon: "user", title: t("patient"), body: t("patientBody") },
    { value: "PHARMACIST", icon: "store", title: t("pharmacist"), body: t("pharmacistBody") },
  ];

  return (
    <fieldset className="flex flex-col gap-3">
      <legend>{legend}</legend>
      {options.map((o) => {
        const on = value === o.value;
        return (
          <label
            key={o.value}
            className={`flex cursor-pointer items-start gap-3 rounded-2xl border-2 p-4 transition has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-primary ${
              on ? "border-primary bg-primary-tint" : "border-border bg-surface"
            }`}
          >
            <input type="radio" name="role" value={o.value} checked={on} onChange={() => onChange(o.value)} className="sr-only" />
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
  );
}
