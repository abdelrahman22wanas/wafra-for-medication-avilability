"use client";

import { useTranslations } from "next-intl";
import { useRef, useState } from "react";
import { StatusChip } from "@/components/ui";
import { smoothWheel } from "./smooth-wheel";
import { useScrollMotion } from "./use-scroll-motion";

const STEPS = ["confirmed", "ranked", "corrected"] as const;

/** An example, and labelled as one. `place` is its position in the list at each step. */
const ROWS = [
  { key: "marina", tone: "out", status: "OUT", hours: 2, place: [0, 2, 2] },
  { key: "alamein", tone: "in", status: "IN_STOCK", hours: 5, place: [1, 1, 1] },
  { key: "newAlamein", tone: "in", status: "IN_STOCK", hours: 1, place: [2, 0, 0] },
] as const;

/** How Wafra works: three facts scroll past an example list that changes with each one. */
export function StockStory() {
  const t = useTranslations("landing");
  const ts = useTranslations("stock");
  const tp = useTranslations("places");
  const tr = useTranslations("reports");
  const scope = useRef<HTMLDivElement>(null);
  const [step, setStep] = useState(0);

  useScrollMotion(scope, (gsap, ScrollTrigger) => {
    gsap.utils.toArray<HTMLElement>("[data-step]").forEach((el, i) => {
      ScrollTrigger.create({ trigger: el, start: "top 62%", end: "bottom 62%", onEnter: () => setStep(i), onEnterBack: () => setStep(i) });
    });
    gsap.matchMedia().add("(prefers-reduced-motion: no-preference)", () => {
      gsap.fromTo(
        "[data-progress]",
        { scaleY: 0 },
        { scaleY: 1, ease: "none", scrollTrigger: { trigger: "[data-steps]", start: "top 62%", end: "bottom 62%", scrub: 0.4 } },
      );
      return smoothWheel(gsap);
    });
  });

  return (
    <div ref={scope} className="mx-auto grid max-w-[75rem] px-5 py-12 md:px-8 md:py-20 lg:grid-cols-2 lg:grid-rows-[auto_1fr] lg:gap-x-20">
      <div>
        <h2 className="max-w-sm type-title">{t("howTitle")}</h2>
      </div>
      {/* The text beside it says the same, so screen readers skip the picture. */}
      <div aria-hidden className="z-10 -mx-5 bg-surface px-5 py-5 max-lg:tall:sticky max-lg:tall:top-0 lg:sticky lg:top-16 lg:col-start-1 lg:row-start-2 lg:mx-0 lg:self-start lg:px-0 lg:py-10">
        <div className="rounded-2xl bg-bg p-4 md:p-5">
          <p className="mb-3 text-sm font-semibold text-text-2">{t("exampleTitle")}</p>
          <ul className="relative h-[15.75rem]">
            {ROWS.map((r) => (
              <li
                key={r.key}
                data-row={r.key}
                className={`absolute inset-x-0 top-0 flex h-19 items-center justify-between gap-3 rounded-xl bg-surface px-4 motion-safe:transition-transform motion-safe:duration-700 motion-safe:ease-[cubic-bezier(0.2,0,0,1)] ${r.place[step] === 0 ? "z-10" : ""}`}
                style={{ transform: `translateY(${r.place[step] * 5.5}rem)` }}
              >
                <span className="min-w-0">
                  <span className="block truncate text-sm font-semibold">{t("examplePharmacy", { place: tp(r.key) })}</span>
                  <span className="block text-xs text-text-2">{t("exampleAgo", { hours: r.hours })}</span>
                </span>
                <span className="flex flex-col items-end gap-1">
                  <StatusChip tone={r.tone}>{ts(`status_${r.status}`)}</StatusChip>
                  {step === 2 && r.key === "alamein" && (
                    <span className="motion-safe:animate-[scroll-reveal_300ms_ease-out]">
                      <StatusChip tone="nc">{tr("needsCheck")}</StatusChip>
                    </span>
                  )}
                </span>
              </li>
            ))}
          </ul>
        </div>
      </div>
      <div data-steps className="relative ps-7 lg:col-start-2 lg:row-span-2 lg:row-start-1">
        <span aria-hidden className="absolute inset-y-0 start-0 w-1 overflow-hidden rounded-full bg-sunken">
          <span data-progress className="block size-full origin-top bg-primary" />
        </span>
        <dl>
          {STEPS.map((k) => (
            <div key={k} data-step={k} className="flex min-h-[38vh] flex-col justify-center py-8 lg:min-h-[52vh]">
              <dt className="type-section">{t(`${k}Title`)}</dt>
              <dd className="mt-2 max-w-prose leading-relaxed text-text-2 md:text-lg">{t(`${k}Body`)}</dd>
            </div>
          ))}
        </dl>
      </div>
    </div>
  );
}
