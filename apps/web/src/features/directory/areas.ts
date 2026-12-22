/** Areas of Matrouh in prisma/data/matrouh-pharmacies.json, along the coast from east to west, then Siwa. */
export const AREAS = [
  "EL_ALAMEIN",
  "SIDI_ABDEL_RAHMAN",
  "EL_HAMMAM",
  "EL_DABAA",
  "RAS_EL_HEKMA",
  "MARSA_MATROUH",
  "EL_NEGEILA",
  "SIDI_BARRANI",
  "EL_SALLOUM",
  "SIWA",
] as const;
export type Area = (typeof AREAS)[number];
export type AreaFilter = Area | "ALL" | "NONE";
