"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";
import { Button, Field, Notice } from "@/components/ui";
import { api, ApiError } from "@/lib/api";
import { useErrorText } from "@/lib/use-error-text";

export const REASONS = ["NOT_THERE", "WRONG_ITEM", "CLOSED"] as const;
export type ReportReason = (typeof REASONS)[number];
const NOTE_MAX = 200;

/** Sheet at the bottom on phones, dialog in the middle on wide screens, for reporting one stock record (21.1, 21.2). Render it only while it is open. */
export function ReportSheet({ stockRecordId, about, onClose }: { stockRecordId: string; about: string; onClose: () => void }) {
  const t = useTranslations("reports");
  const tc = useTranslations("common");
  const errorText = useErrorText();
  const qc = useQueryClient();
  const dialog = useRef<HTMLDialogElement>(null);
  const [reason, setReason] = useState<ReportReason>("NOT_THERE");
  const [note, setNote] = useState("");
  const send = useMutation({
    mutationFn: () => api("/reports", { body: { stockRecordId, reason, note: note.trim() || undefined }, device: true }),
    onSuccess: () => Promise.all(["stock-records", "pharmacy"].map((key) => qc.invalidateQueries({ queryKey: [key] }))),
  });

  useEffect(() => {
    const el = dialog.current;
    el?.showModal(); // keeps the keyboard focus inside and closes with Escape
    return () => el?.close();
  }, []);

  return (
    <dialog
      ref={dialog}
      aria-labelledby="report-title"
      onCancel={onClose}
      onClick={(e) => e.target === e.currentTarget && onClose()}
      className="mx-auto mt-auto mb-0 w-full max-w-md rounded-t-3xl md:my-auto md:rounded-3xl border border-border bg-surface p-0 text-text backdrop:bg-black/50"
    >
      <div className="flex flex-col gap-4 p-5">
        <div>
          <h2 id="report-title" className="type-section">
            {send.isSuccess ? t("thanksTitle") : t("sheetTitle")}
          </h2>
          <p className="text-sm text-text-2"><bdi>{about}</bdi></p>
        </div>
        {send.isSuccess ? (
          <>
            <p role="status">{t("thanks")}</p>
            <Button full onClick={onClose}>
              {t("done")}
            </Button>
          </>
        ) : (
          <form
            className="flex flex-col gap-4"
            onSubmit={(e) => {
              e.preventDefault();
              send.mutate();
            }}
          >
            <fieldset className="flex flex-col gap-2">
              <legend className="mb-2 text-sm font-semibold text-text-2">{t("question")}</legend>
              {REASONS.map((r) => (
                <label key={r} className="flex min-h-12 items-center gap-3 rounded-xl border border-field px-4 has-checked:border-primary has-checked:bg-primary-tint">
                  <input type="radio" name="reason" value={r} checked={reason === r} onChange={() => setReason(r)} className="size-4 accent-primary" />
                  <span className="text-sm font-medium">{t(`reason_${r}`)}</span>
                </label>
              ))}
            </fieldset>
            <Field label={t("note")} htmlFor="report-note" hint={t("noteCount", { count: note.length, max: NOTE_MAX })}>
              <textarea
                id="report-note"
                rows={3}
                maxLength={NOTE_MAX}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                className="w-full rounded-xl border border-field bg-surface px-4 py-3 text-base outline-none focus:border-primary"
              />
            </Field>
            <Notice>{t("privacy")}</Notice>
            {send.isError && (
              <Notice type="error">
                {send.error instanceof ApiError && send.error.code === "REPORT_ALREADY_SUBMITTED" ? t("alreadyReported") : errorText(send.error)}
              </Notice>
            )}
            <div className="grid grid-cols-2 gap-2">
              <Button type="button" variant="secondary" onClick={onClose}>
                {tc("cancel")}
              </Button>
              <Button type="submit" loading={send.isPending}>
                {t("send")}
              </Button>
            </div>
          </form>
        )}
      </div>
    </dialog>
  );
}
