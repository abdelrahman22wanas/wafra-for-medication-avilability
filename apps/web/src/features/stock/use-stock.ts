"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useCallback, useEffect, useState, useSyncExternalStore } from "react";
import { api, isOffline } from "@/lib/api";
import { enqueue, type QueuedUpdate, readQueue, removeSent, type StockStatus } from "./offline-queue";

export interface StockRow {
  product: { id: string; tradeName: string; tradeNameAr: string | null };
  status: StockStatus | null;
  confirmedAt: string | null;
}

function subscribe(onChange: () => void) {
  window.addEventListener("online", onChange);
  window.addEventListener("offline", onChange);
  return () => {
    window.removeEventListener("online", onChange);
    window.removeEventListener("offline", onChange);
  };
}
const useOnline = () => useSyncExternalStore(subscribe, () => navigator.onLine, () => true);

export function useStock(q: string) {
  const qc = useQueryClient();
  const online = useOnline();
  const [queue, setQueue] = useState<QueuedUpdate[]>([]);
  const [lastUpdateId, setLastUpdateId] = useState<string | null>(null);

  const items = useQuery({
    queryKey: ["stock", "items", q],
    queryFn: () => api<StockRow[]>(`/stock/items?q=${encodeURIComponent(q)}`),
    enabled: q.length > 0,
  });
  const recent = useQuery({ queryKey: ["stock", "recent"], queryFn: () => api<StockRow[]>("/stock/recent") });

  const refresh = useCallback(() => qc.invalidateQueries({ queryKey: ["stock"] }), [qc]);

  // Send what was saved offline, once at the start and again each time the connection is back.
  useEffect(() => {
    let active = true;
    void (async () => {
      let waiting = await readQueue();
      if (online && waiting.length > 0) {
        try {
          await api("/stock/sync", { body: { updates: waiting } });
          waiting = await removeSent(waiting);
          await refresh();
        } catch {
          // Still saved on the phone; the screen keeps showing how many are waiting.
        }
      }
      if (active) setQueue(waiting);
    })();
    return () => {
      active = false;
    };
  }, [online, refresh]);

  const setStatus = useMutation({
    networkMode: "always", // offline updates go to the queue instead of being paused
    mutationFn: async (v: { productId: string; status: StockStatus }) => {
      if (isOffline()) {
        setQueue(await enqueue({ ...v, clientTimestamp: new Date().toISOString() }));
        return null;
      }
      return api<{ updateId: string }>(`/stock/${v.productId}`, { method: "PUT", body: { status: v.status } });
    },
    onSuccess: (r) => {
      setLastUpdateId(r?.updateId ?? null);
      void refresh();
    },
  });

  const confirm = useMutation({
    mutationFn: (productId: string) => api(`/stock/${productId}/confirm`, { method: "POST" }),
    onSuccess: refresh,
  });

  const undo = useMutation({
    mutationFn: (updateId: string) => api(`/stock/undo/${updateId}`, { method: "POST" }),
    onSettled: () => {
      setLastUpdateId(null);
      void refresh();
    },
  });

  const clearUndo = useCallback(() => setLastUpdateId(null), []);
  return { items, recent, setStatus, confirm, undo, online, queue, lastUpdateId, clearUndo };
}
