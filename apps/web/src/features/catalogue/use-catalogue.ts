"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";
import type { MedicineSummary } from "@wafra/shared";
import { api } from "@/lib/api";

export const GAPS = ["price", "strength", "form", "ingredients", "prescription"] as const;
export type Gap = (typeof GAPS)[number];
export type AdminMedicine = MedicineSummary & { barcode: string | null; manufacturer: string | null; price: number | null };

export function useCatalogue({ q, missing, page }: { q: string; missing?: Gap | ""; page: number }, enabled = true) {
  const params = new URLSearchParams({ page: String(page), ...(q && { q }), ...(missing && { missing }) });
  return useQuery({
    queryKey: ["admin", "catalogue", params.toString()],
    queryFn: () => api<{ total: number; pages: number; medicines: AdminMedicine[] }>(`/admin/catalogue?${params}`),
    placeholderData: keepPreviousData,
    enabled,
  });
}
