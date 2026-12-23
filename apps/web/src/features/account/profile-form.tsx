"use client";

import { useTranslations } from "next-intl";
import { useState } from "react";
import { Button, Field, Input, Notice } from "@/components/ui";
import { api, ApiError } from "@/lib/api";
import { useErrorText } from "@/lib/use-error-text";

type Profile = { name: string; username: string };

/** Name and username: asked once after the first sign-in, and changed in Settings. */
export function ProfileForm({
  name = "",
  username = "",
  submitLabel,
  onSaved,
  onCancel,
}: Partial<Profile> & { submitLabel: string; onSaved: () => void; onCancel?: () => void }) {
  const t = useTranslations("profile");
  const tc = useTranslations("common");
  const errorText = useErrorText();
  const [values, setValues] = useState<Profile>({ name, username });
  const [errors, setErrors] = useState<Partial<Profile> & { form?: string }>({});
  const [loading, setLoading] = useState(false);

  const change = (key: keyof Profile) => (e: React.ChangeEvent<HTMLInputElement>) => {
    setValues((v) => ({ ...v, [key]: e.target.value }));
    setErrors((v) => ({ ...v, [key]: undefined, form: undefined }));
  };

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setErrors({});
    try {
      await api("/me/profile", { method: "PUT", body: values });
      onSaved();
    } catch (err) {
      const e = err instanceof ApiError ? err : null;
      const wrong = ((e?.data.fields as { path: string }[] | undefined) ?? []).map((f) => f.path);
      if (e?.code === "USERNAME_TAKEN") setErrors({ username: t("usernameTaken") });
      else if (wrong.length) {
        setErrors({
          name: wrong.includes("name") ? t("nameInvalid") : undefined,
          username: wrong.includes("username") ? t("usernameHint") : undefined,
        });
      } else setErrors({ form: errorText(err) });
      setLoading(false);
    }
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-5" noValidate>
      <Field label={t("name")} htmlFor="name" error={errors.name}>
        <Input id="name" autoComplete="name" dir="auto" maxLength={60} value={values.name} onChange={change("name")} invalid={!!errors.name} required />
      </Field>
      <Field label={t("username")} htmlFor="username" hint={t("usernameHint")} error={errors.username}>
        <Input
          id="username"
          autoComplete="username"
          autoCapitalize="none"
          spellCheck={false}
          dir="ltr"
          maxLength={20}
          value={values.username}
          onChange={change("username")}
          invalid={!!errors.username}
          required
          className="text-start"
        />
      </Field>
      {errors.form && <Notice type="error">{errors.form}</Notice>}
      <div className="flex gap-3">
        {onCancel && (
          <Button type="button" variant="secondary" full onClick={onCancel} disabled={loading}>
            {tc("cancel")}
          </Button>
        )}
        <Button type="submit" full loading={loading} disabled={!values.name.trim() || !values.username.trim()}>
          {submitLabel}
        </Button>
      </div>
    </form>
  );
}
