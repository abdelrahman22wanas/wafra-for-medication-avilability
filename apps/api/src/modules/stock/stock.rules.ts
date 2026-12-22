export const UNDO_WINDOW_MS = 4_000; // 17.2
export const ALERT_COOLDOWN_MS = 24 * 60 * 60 * 1000; // 22.x: once per medicine+pharmacy per 24 h

export function canUndo(createdAt: Date, now: Date = new Date()): boolean {
  const age = now.getTime() - createdAt.getTime();
  return age >= 0 && age <= UNDO_WINDOW_MS;
}

export function isCoolingDown(lastNotifiedAt: Date | null, now: Date = new Date()): boolean {
  if (!lastNotifiedAt) return false;
  return now.getTime() - lastNotifiedAt.getTime() < ALERT_COOLDOWN_MS;
}

/** 17.3: an offline update loses if the server record was changed after it was made (newest wins). */
export function isStaleUpdate(serverUpdatedAt: Date | null, clientTimestamp: Date): boolean {
  return serverUpdatedAt !== null && serverUpdatedAt.getTime() > clientTimestamp.getTime();
}

export function haversineKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const rad = (d: number) => (d * Math.PI) / 180;
  const dLat = rad(lat2 - lat1);
  const dLng = rad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(rad(lat1)) * Math.cos(rad(lat2)) * Math.sin(dLng / 2) ** 2;
  return 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}
