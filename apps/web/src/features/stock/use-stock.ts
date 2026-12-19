'use client';
import { useCallback, useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api/client'; // typed API client (shared)
import { clearQueue, enqueue, readQueue, type StockStatus } from './offline-queue';

export function useOnline() {
  const [online, setOnline] = useState(true);
  useEffect(() => {
    setOnline(navigator.onLine);
    const on = () => setOnline(true);
    const off = () => setOnline(false);
    window.addEventListener('online', on);
    window.addEventListener('offline', off);
    return () => { window.removeEventListener('online', on); window.removeEventListener('offline', off); };
  }, []);
  return online;
}

export function useStock(q: string) {
  const qc = useQueryClient();
  const online = useOnline();
  const [pending, setPending] = useState(0);
  const [lastUpdateId, setLastUpdateId] = useState<string | null>(null);

  const items = useQuery({
    queryKey: ['stock-items', q],
    queryFn: () => api.get(`/stock/items?q=${encodeURIComponent(q)}`),
    enabled: q.length > 0,
  });
  const recent = useQuery({ queryKey: ['stock-recent'], queryFn: () => api.get('/stock/recent') });

  const refresh = () => { qc.invalidateQueries({ queryKey: ['stock-items'] }); qc.invalidateQueries({ queryKey: ['stock-recent'] }); };

  const flush = useCallback(async () => {
    const queue = await readQueue();
    if (queue.length === 0) return;
    await api.post('/stock/sync', { updates: queue });
    await clearQueue();
    setPending(0);
    refresh();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => { readQueue().then((q) => setPending(q.length)); }, []);
  useEffect(() => { if (online) flush().catch(() => undefined); }, [online, flush]);

  const setStatus = useMutation({
    mutationFn: async (v: { productId: string; status: StockStatus }) => {
      if (!navigator.onLine) {
        const q = await enqueue({ ...v, clientTimestamp: new Date().toISOString() });
        setPending(q.length);
        return null;
      }
      return api.put(`/stock/${v.productId}`, { status: v.status }) as Promise<{ updateId: string }>;
    },
    onSuccess: (r) => { setLastUpdateId(r?.updateId ?? null); refresh(); },
  });

  const confirm = useMutation({
    mutationFn: (productId: string) => api.post(`/stock/${productId}/confirm`, {}),
    onSuccess: refresh,
  });

  const undo = useMutation({
    mutationFn: (updateId: string) => api.post(`/stock/undo/${updateId}`, {}),
    onSuccess: () => { setLastUpdateId(null); refresh(); },
  });

  return { items, recent, setStatus, confirm, undo, online, pending, lastUpdateId, clearUndo: () => setLastUpdateId(null) };
}
