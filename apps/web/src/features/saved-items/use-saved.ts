"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";

export type SavedKind = "medicines" | "pharmacies";
export type SavedData = {
  medicines: { id: string; productId: string; product: { tradeName: string; tradeNameAr: string | null } | null; inStock: number; needsCheck: number; low: number }[];
  pharmacies: { id: string; pharmacyId: string; pharmacy: { name: string; district: string; status: string }; inStock: number }[];
};

export const useSaved = () => useQuery({ queryKey: ["saved"], queryFn: () => api<SavedData>("/saved") });

export function useSaveItem() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ kind, id, save }: { kind: SavedKind; id: string; save: boolean }) =>
      api(`/saved/${kind}`, { method: save ? "POST" : "DELETE", body: { id } }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["saved"] }),
  });
}
