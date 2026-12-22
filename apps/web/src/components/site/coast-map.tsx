"use client";

import { useTranslations } from "next-intl";
import { useRef } from "react";
import { useScrollMotion } from "./use-scroll-motion";

/** Places Wafra covers, at their real positions. North is up, so the map never flips in Arabic. */
const PLACES = [
  { key: "sidi", lat: 30.9721, lng: 28.7395, side: "below" },
  { key: "ghazala", lat: 30.8854, lng: 28.8612, side: "below" },
  { key: "alamein", lat: 30.8231, lng: 28.9536, side: "below" },
  { key: "newAlamein", lat: 30.8461, lng: 28.9712, side: "above" },
  { key: "marina", lat: 30.834, lng: 29.028, side: "below" },
] as const;

const x = (lng: number) => ((lng - 28.68) / 0.42) * 100;
const y = (lat: number) => 34 + ((30.98 - lat) / 0.18) * 40;

const ROAD = `M0 30 ${PLACES.filter((p) => p.key !== "newAlamein")
  .map((p) => `L${x(p.lng) * 10} ${y(p.lat)}`)
  .join(" ")} L1000 74`;

/**
 * The coast from Sidi Abdel Rahman to Marina. The land has the page colour, so the page continues from it.
 * With `travel`, scrolling drives along the coast road from west to east and each town lights up on the way.
 */
export function CoastMap({ className = "", travel = false }: { className?: string; travel?: boolean }) {
  const t = useTranslations("places");
  const map = useRef<HTMLDivElement>(null);

  useScrollMotion(map, (gsap) => {
    if (!travel) return;
    gsap.matchMedia().add("(prefers-reduced-motion: no-preference)", () => {
      // One unit of the timeline is one percent of the map's width, so a town lights up when the road reaches it.
      const drive = gsap.timeline({
        defaults: { ease: "none" },
        scrollTrigger: { trigger: map.current, start: "clamp(top 85%)", end: "clamp(bottom 45%)", scrub: 0.6 },
      });
      drive.fromTo("[data-road]", { clipPath: "inset(0% 100% 0% 0%)" }, { clipPath: "inset(0% 0% 0% 0%)", duration: 100 }, 0);
      PLACES.forEach((p) => drive.fromTo(`[data-pin=${p.key}]`, { scale: 1 }, { scale: 1.6, duration: 6 }, x(p.lng) - 3));
    });
  });

  return (
    <div ref={map} dir="ltr" className={`relative overflow-x-clip bg-sea text-on-sea ${className}`}>
      <svg aria-hidden viewBox="0 0 1000 100" preserveAspectRatio="none" className="absolute inset-0 size-full">
        <path
          className="fill-bg"
          d="M0 14C45 16 60 21 100 23S165 21 205 27S270 36 325 36S400 35 445 40S520 51 575 52S650 56 700 60S770 59 830 55S930 57 1000 57V100H0Z"
        />
        <path className="fill-none stroke-road" strokeWidth={2} vectorEffect="non-scaling-stroke" d={ROAD} />
      </svg>
      {travel && (
        <svg
          aria-hidden
          data-road
          viewBox="0 0 1000 100"
          preserveAspectRatio="none"
          className="absolute inset-0 size-full"
          style={{ clipPath: "inset(0% 100% 0% 0%)" }}
        >
          <path className="fill-none stroke-primary" strokeWidth={4} vectorEffect="non-scaling-stroke" d={ROAD} />
        </svg>
      )}
      <p className="absolute start-[58%] top-[14%] text-sm opacity-75">{t("sea")}</p>
      <ul aria-label={t("label")}>
        {PLACES.map((p) => (
          <li key={p.key} className="absolute" style={{ left: `${x(p.lng)}%`, top: `${y(p.lat)}%` }}>
            <span aria-hidden data-pin={p.key} className="absolute -start-1.5 -top-1.5 size-3 rounded-full bg-primary ring-3 ring-bg" />
            <span
              className={`absolute w-max max-w-24 -translate-x-1/2 text-center text-xs leading-tight font-semibold md:max-w-none md:text-sm ${
                p.side === "above" ? "bottom-10 md:bottom-9" : "top-3 rounded bg-bg px-1 py-0.5 text-text"
              }`}
            >
              {t(p.key)}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
