"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import type { MedicineSummary, SearchResultItem } from "@wafra/shared";
import { api } from "@/lib/api";

export const useSuggest = (q: string, lang: string) =>
  useQuery({
    queryKey: ["suggest", q, lang],
    enabled: q.trim().length >= 2,
    staleTime: 30_000,
    queryFn: () => api<MedicineSummary[]>(`/search/suggest?q=${encodeURIComponent(q.trim())}&lang=${lang}`),
  });

export const useSearch = (q: string, inStock: boolean, openNow: boolean) =>
  useQuery({
    queryKey: ["search", q, inStock, openNow],
    enabled: q.trim().length > 0,
    queryFn: () =>
      api<{ count: number; results: SearchResultItem[] }>(
        `/search?q=${encodeURIComponent(q.trim())}${inStock ? "&inStock=true" : ""}${openNow ? "&openNow=true" : ""}`,
        { device: true },
      ),
  });

export const useCommon = () => useQuery({ queryKey: ["common"], queryFn: () => api<MedicineSummary[]>("/medicines/common") });

export function useRecent() {
  const qc = useQueryClient();
  const onSuccess = () => qc.invalidateQueries({ queryKey: ["recent"] });
  return {
    list: useQuery({ queryKey: ["recent"], queryFn: () => api<{ id: string; query: string }[]>("/search/recent", { device: true }) }),
    /** One search, or all of them when no ID is given. */
    remove: useMutation({
      mutationFn: (id?: string) => api(id ? `/search/recent/${id}` : "/search/recent", { method: "DELETE", device: true }),
      onSuccess,
    }),
  };
}

export const resolveBarcode = (code: string) =>
  api<{ status: "FOUND"; medicine: MedicineSummary } | { status: "UNKNOWN"; code: string }>(`/barcode/${code}`);

export const linkBarcode = (code: string, productId: string) =>
  api("/barcode/link", { body: { code, productId }, device: true });

export function useDebounced<T>(value: T, ms = 300): T {
  const [settled, setSettled] = useState(value);
  useEffect(() => {
    const id = setTimeout(() => setSettled(value), ms);
    return () => clearTimeout(id);
  }, [value, ms]);
  return settled;
}
