"use client";

import { useTranslations } from "next-intl";
import { Icon } from "@/components/ui";
import { type SavedKind, useSaved, useSaveItem } from "./use-saved";

/** Heart that saves or removes one medicine or pharmacy (23.1). */
export function SaveButton({ kind, id, name }: { kind: SavedKind; id: string; name: string }) {
  const t = useTranslations("saved");
  const { data } = useSaved();
  const change = useSaveItem();
  const saved = kind === "medicines" ? data?.medicines.some((m) => m.productId === id) : data?.pharmacies.some((p) => p.pharmacyId === id);

  return (
    <div className="flex shrink-0 flex-col items-end">
      <button
        type="button"
        aria-pressed={!!saved}
        aria-label={t("saveItem", { name })}
        disabled={!data || change.isPending}
        onClick={() => change.mutate({ kind, id, save: !saved })}
        className="inline-flex size-11 items-center justify-center rounded-full text-primary hover:bg-primary-tint disabled:opacity-50"
      >
        <Icon name="heart" size={22} className={saved ? "fill-current" : undefined} />
      </button>
      {change.isError && (
        <p role="alert" className="text-xs text-out">
          {t("saveFailed")}
        </p>
      )}
    </div>
  );
}
