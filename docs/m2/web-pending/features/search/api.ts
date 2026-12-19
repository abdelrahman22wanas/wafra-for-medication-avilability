'use client';
import { useQuery } from '@tanstack/react-query';
import type { MedicineDetails, MedicineSummary, SearchResultItem } from '@wafra/shared';

const BASE = process.env.NEXT_PUBLIC_API_URL ?? '/api';

export function getDeviceId(): string {
  try {
    let id = localStorage.getItem('wafra-device-id');
    if (!id) { id = crypto.randomUUID(); localStorage.setItem('wafra-device-id', id); }
    return id;
  } catch { return 'anonymous-device'; }
}

async function api<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${BASE}${path}`, {
    ...init,
    credentials: 'include',
    headers: { 'Content-Type': 'application/json', 'x-device-id': getDeviceId(), ...init?.headers },
  });
  if (!res.ok) throw new Error((await res.json().catch(() => ({}))).message ?? res.statusText);
  return res.json();
}

export const useSuggest = (q: string, lang: string) =>
  useQuery({ queryKey: ['suggest', q, lang], enabled: q.trim().length >= 2, staleTime: 30_000,
    queryFn: () => api<MedicineSummary[]>(`/search/suggest?q=${encodeURIComponent(q)}&lang=${lang}`) });

export const useSearch = (q: string, inStock: boolean, openNow: boolean) =>
  useQuery({ queryKey: ['search', q, inStock, openNow], enabled: q.trim().length > 0, retry: 2,
    queryFn: () => api<{ count: number; results: SearchResultItem[] }>(
      `/search?q=${encodeURIComponent(q)}${inStock ? '&inStock=true' : ''}${openNow ? '&openNow=true' : ''}`) });

export const useRecent = () =>
  useQuery({ queryKey: ['recent'], queryFn: () => api<{ id: string; query: string }[]>('/search/recent') });

export const useCommon = () =>
  useQuery({ queryKey: ['common'], queryFn: () => api<MedicineSummary[]>('/medicines/common') });

export const useMedicine = (id: string) =>
  useQuery({ queryKey: ['medicine', id], queryFn: () => api<MedicineDetails>(`/medicines/${id}`) });

export const resolveBarcode = (code: string) =>
  api<{ status: 'FOUND'; medicine: MedicineSummary } | { status: 'UNKNOWN'; code: string }>(`/barcode/${code}`);

export const linkBarcode = (code: string, productId: string) =>
  api('/barcode/link', { method: 'POST', body: JSON.stringify({ code, productId }) });

export const removeRecent = (id: string) => api(`/search/recent/${id}`, { method: 'DELETE' });
export const clearRecent = () => api('/search/recent', { method: 'DELETE' });

export function useDebounced<T>(value: T, ms = 300): T {
  const { useState, useEffect } = require('react') as typeof import('react');
  const [v, setV] = useState(value);
  useEffect(() => { const t = setTimeout(() => setV(value), ms); return () => clearTimeout(t); }, [value, ms]);
  return v;
}
