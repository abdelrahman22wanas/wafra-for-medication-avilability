import { get, update } from "idb-keyval";

export type StockStatus = "IN_STOCK" | "LOW" | "OUT";
export interface QueuedUpdate {
  productId: string;
  status: StockStatus;
  clientTimestamp: string; // ISO
}

const KEY = "wafra:stock-queue";

export async function readQueue(): Promise<QueuedUpdate[]> {
  return (await get<QueuedUpdate[]>(KEY)) ?? [];
}

/** Newest wins per product while offline: keep only the latest queued update for each medicine. */
export async function enqueue(u: QueuedUpdate): Promise<QueuedUpdate[]> {
  await update<QueuedUpdate[]>(KEY, (q) => [...(q ?? []).filter((x) => x.productId !== u.productId), u]);
  return readQueue();
}

/** Removes only what was sent, so an update made while syncing is not lost. */
export async function removeSent(sent: QueuedUpdate[]): Promise<QueuedUpdate[]> {
  const same = (a: QueuedUpdate, b: QueuedUpdate) => a.productId === b.productId && a.clientTimestamp === b.clientTimestamp;
  await update<QueuedUpdate[]>(KEY, (q) => (q ?? []).filter((x) => !sent.some((s) => same(s, x))));
  return readQueue();
}
