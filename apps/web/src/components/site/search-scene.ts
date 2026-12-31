/** What the "How it works" picture shows, and when. An illustration: no real pharmacies, names or distances. */

export const VIEW = { width: 480, height: 360 } as const;

/** The tip of the pin. The rings and the route start here. */
export const PIN = { x: 240, y: 190 } as const;

/** Radius of a ring when it has crossed the whole map. */
export const RING = 230;

export type Pharmacy = { id: string; x: number; y: number; tone: "in" | "low" | "out" | "unc"; label: "above" | "below" };

/** Nearest first. The nearest one is out of stock on purpose: that is the trip Wafra saves. */
export const PHARMACIES: readonly Pharmacy[] = [
  { id: "a", x: 185, y: 145, tone: "out", label: "above" },
  { id: "b", x: 345, y: 235, tone: "in", label: "below" },
  { id: "c", x: 100, y: 270, tone: "low", label: "below" },
  { id: "d", x: 385, y: 75, tone: "unc", label: "above" },
];

/** Where the route goes, along the streets. */
export const TARGET = PHARMACIES[1];
export const ROUTE = "M240 190H292Q300 190 300 198V227Q300 235 308 235H345";
/** GSAP rounds dash offsets to whole numbers, so the length counts as 1000 and not as 1. */
export const ROUTE_LENGTH = 1000;

/** The part of the map beside step 3 on phones: the pin, the way and the pharmacy. */
export const CLOSE_UP = { x: 185, y: 124, width: 240, height: 180 } as const;

/**
 * One unit is the scroll from one step to the next. The picture is held from 1 to 3 and starts to play while it
 * still comes up the screen. Each part starts right after the one before, so scrolling always changes something.
 */
export const PARTS = [
  { at: 0.4, duration: 0.6 },
  { at: 1.05, duration: 0.85 },
  { at: 1.9, duration: 0.8 },
] as const;
export const END = 3;

export const distance = (p: { x: number; y: number }) => Math.hypot(p.x - PIN.x, p.y - PIN.y);
