/** Opens the phone's map app with directions to a known position. */
export const directionsUrl = (p: { latitude: number; longitude: number }) => `https://www.google.com/maps/dir/?api=1&destination=${p.latitude},${p.longitude}`;

/** Searches the map for a place whose position is not known. */
export const mapSearchUrl = (text: string) => `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(text)}`;

export type Position = { latitude: number; longitude: number };

/** Straight-line distance. It runs in the browser, so the patient's position is never sent anywhere. */
export function distanceKm(a: Position, b: Position) {
  const rad = (d: number) => (d * Math.PI) / 180;
  const h =
    Math.sin(rad(b.latitude - a.latitude) / 2) ** 2 +
    Math.cos(rad(a.latitude)) * Math.cos(rad(b.latitude)) * Math.sin(rad(b.longitude - a.longitude) / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.sqrt(h));
}
