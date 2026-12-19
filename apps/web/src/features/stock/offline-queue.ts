import { get, set } from 'idb-keyval';

export type StockStatus = 'IN_STOCK' | 'LOW' | 'OUT';
export interface QueuedUpdate {
  productId: string;
  status: StockStatus;
  clientTimestamp: string; // ISO
}

const KEY = 'wafra:stock-queue';

export async function readQueue(): Promise<QueuedUpdate[]> {
  return (await get<QueuedUpdate[]>(KEY)) ?? [];
}

/** Newest wins per product while offline: keep only the latest queued update for each medicine. */
export async function enqueue(u: QueuedUpdate): Promise<QueuedUpdate[]> {
  const q = (await readQueue()).filter((x) => x.productId !== u.productId);
  q.push(u);
  await set(KEY, q);
  return q;
}

export async function clearQueue() {
  await set(KEY, []);
}
