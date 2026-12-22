"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";
import { Button, ButtonLink, Notice } from "@/components/ui";
import { api } from "@/lib/api";
import { PickupCode, useOrderErrorText } from "./order-card";

const QUANTITIES = [1, 2, 3];

/** Reserve one medicine at one pharmacy. Same sheet and dialog shape as ReportSheet. Render it only while it is open. */
export function ReserveSheet({ stockRecordId, pharmacyName, onClose }: { stockRecordId: string; pharmacyName: string; onClose: () => void }) {
  const t = useTranslations("orders");
  const tc = useTranslations("common");
  const errorText = useOrderErrorText();
  const qc = useQueryClient();
  const dialog = useRef<HTMLDialogElement>(null);
  const [quantity, setQuantity] = useState(1);
  const reserve = useMutation({
    mutationFn: () => api<{ code: string }>("/orders", { body: { stockRecordId, quantity } }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["orders"] }),
  });

  useEffect(() => {
    const el = dialog.current;
    el?.showModal(); // keeps the keyboard focus inside and closes with Escape
    return () => el?.close();
  }, []);

  return (
    <dialog
      ref={dialog}
      aria-labelledby="reserve-title"
      onCancel={onClose}
      onClick={(e) => e.target === e.currentTarget && onClose()}
      className="mx-auto mt-auto mb-0 w-full max-w-md rounded-t-3xl border border-border bg-surface p-0 text-text backdrop:bg-black/50 md:my-auto md:rounded-3xl"
    >
      <div className="flex flex-col gap-4 p-5">
        <div>
          <h2 id="reserve-title" className="text-lg font-bold">
            {t(reserve.isSuccess ? "doneTitle" : "sheetTitle")}
          </h2>
          <p className="text-sm text-text-2">
            <bdi>{pharmacyName}</bdi>
          </p>
        </div>
        {reserve.isSuccess ? (
          <>
            <PickupCode code={reserve.data.code} />
            <p role="status" className="text-sm">
              {t("done")}
            </p>
            <div className="grid grid-cols-2 gap-2">
              <Button variant="secondary" onClick={onClose}>
                {t("close")}
              </Button>
              <ButtonLink href="/app/orders">{t("see")}</ButtonLink>
            </div>
          </>
        ) : (
          <form
            className="flex flex-col gap-4"
            onSubmit={(e) => {
              e.preventDefault();
              reserve.mutate();
            }}
          >
            <fieldset>
              <legend className="mb-2 text-sm font-semibold text-text-2">{t("howMany")}</legend>
              <div className="grid grid-cols-3 gap-2">
                {QUANTITIES.map((n) => (
                  <label
                    key={n}
                    className="flex min-h-12 cursor-pointer items-center justify-center rounded-xl border border-border text-sm font-semibold has-checked:border-primary has-checked:bg-primary-tint has-checked:text-primary has-focus-visible:outline-2 has-focus-visible:outline-primary"
                  >
                    <input type="radio" name="quantity" value={n} checked={quantity === n} onChange={() => setQuantity(n)} className="sr-only" />
                    {t("packs", { count: n })}
                  </label>
                ))}
              </div>
            </fieldset>
            <Notice>{t("payNotice")}</Notice>
            <p className="text-xs text-text-2">{t("prescriptionNotice")}</p>
            {reserve.isError && <Notice type="error">{errorText(reserve.error)}</Notice>}
            <div className="grid grid-cols-2 gap-2">
              <Button type="button" variant="secondary" onClick={onClose}>
                {tc("cancel")}
              </Button>
              <Button type="submit" loading={reserve.isPending}>
                {t("reserve")}
              </Button>
            </div>
          </form>
        )}
      </div>
    </dialog>
  );
}
