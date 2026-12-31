"use client";

import { useFormatter, useTranslations } from "next-intl";
import { useRef } from "react";
import { Icon, StatusChip } from "@/components/ui";
import styles from "./how-it-works.module.css";
import { CLOSE_UP, distance, END, PARTS, PHARMACIES, PIN, RING, ROUTE, ROUTE_LENGTH, TARGET, VIEW } from "./search-scene";
import { useScrollMotion } from "./use-scroll-motion";

/** The same condition as how-it-works.module.css. */
const WIDE = "(min-width: 48rem) and (min-height: 35rem)";
const MOTION = "(prefers-reduced-motion: no-preference)";

const STEPS = ["find", "compare", "go"] as const;

type Timeline = gsap.core.Timeline;
type Select = (selector: string) => HTMLElement[];

/**
 * How Wafra works, told by the scroll: a name is typed, pharmacies answer as a ring reaches them, and a route draws
 * to one that has the medicine. The markup is the finished picture and the motion winds it back, so it is complete
 * without the motion. The steps say the same in words, so screen readers skip the pictures.
 */
export function HowItWorks() {
  const t = useTranslations("landing");
  const format = useFormatter();
  const play = useRef<HTMLDivElement>(null);

  useScrollMotion(play, (gsap) => {
    const root = play.current;
    if (!root) return;
    const media = gsap.matchMedia();

    media.add(`${WIDE} and ${MOTION}`, () => {
      const all: Select = gsap.utils.selector(root);
      const [frame] = all("[data-frame]");
      const [stage] = all("[data-stage]");
      const inStage: Select = gsap.utils.selector(stage);
      const top = () => parseFloat(getComputedStyle(frame).top) || 0;
      const unit = () => (root.offsetHeight - frame.offsetHeight) / 2;
      const scene = gsap.timeline({
        defaults: { ease: "none" },
        scrollTrigger: { trigger: root, start: () => `top ${top() + unit()}px`, end: () => `top ${top() - 2 * unit()}px`, scrub: 0.4, invalidateOnRefresh: true },
      });
      [typing, answers, route].forEach((add, i) => add(scene, inStage, PARTS[i].at, PARTS[i].duration));
      // A number lights up when its part of the picture begins, just as the line reaches it.
      all("[data-ahead]").forEach((cover, i) => scene.fromTo(cover, { opacity: 1 }, { opacity: 0, duration: 0.06 }, PARTS[i].at));
      const line = all("[data-line]");
      scene.fromTo(line, { scaleY: 0 }, { scaleY: 0.5, duration: PARTS[1].at - PARTS[0].at }, PARTS[0].at);
      scene.to(line, { scaleY: 1, duration: PARTS[2].at - PARTS[1].at }, PARTS[1].at);
      scene.set({}, {}, END);
      windBack(scene);
    });

    media.add(`${MOTION} and (not (${WIDE}))`, () => {
      const pictures = gsap.utils.toArray<HTMLElement>("[data-picture]", root);
      [typing, answers, route].forEach((add, i) => {
        const part = gsap.timeline({
          defaults: { ease: "none" },
          scrollTrigger: { trigger: pictures[i], start: "top 78%", end: "top 28%", scrub: 0.4 },
        });
        add(part, gsap.utils.selector(pictures[i]), 0, 1);
        windBack(part);
      });
    });
  });

  const card = "overflow-hidden rounded-2xl bg-surface";
  const pictures = [
    <SearchPicture key="find" className="bg-surface" />,
    <MapPicture key="compare" className={`h-60 ${card}`} />,
    <MapPicture key="go" route closeUp className={`h-60 ${card}`} />,
  ];

  return (
    <div className={`mx-auto max-w-[75rem] px-5 py-12 md:px-8 md:py-20 ${styles.scene}`}>
      <div ref={play} className={styles.play}>
        <div data-frame className={styles.frame}>
          <h2 id="how-title" className="type-title">
            {t("sceneTitle")}
          </h2>
          <div className={styles.rail}>
            <span aria-hidden className={`w-1 overflow-hidden rounded-full bg-border ${styles.track}`}>
              <span data-line className="block size-full origin-top bg-primary" />
            </span>
            <ol className={styles.steps}>
              {STEPS.map((step, i) => (
                <li key={step} className="relative flex flex-col gap-4">
                  <div aria-hidden data-picture className={styles.picture}>
                    {pictures[i]}
                  </div>
                  <div className="flex gap-4">
                    <span className="relative flex size-10 shrink-0 items-center justify-center rounded-full bg-primary font-semibold text-on-primary ring-4 ring-bg">
                      {format.number(i + 1)}
                      {/* Covers the number until its part of the picture begins. */}
                      <span aria-hidden data-ahead className="absolute inset-0 flex items-center justify-center rounded-full bg-surface text-text-2 opacity-0">
                        {format.number(i + 1)}
                      </span>
                    </span>
                    <div className="pt-1">
                      <h3 className="type-section">{t(`${step}Title`)}</h3>
                      <p className="mt-2 max-w-[36ch] leading-relaxed text-text-2 md:text-lg">{t(`${step}Body`)}</p>
                    </div>
                  </div>
                </li>
              ))}
            </ol>
          </div>
          <div aria-hidden data-stage className={`flex-col gap-3 p-5 ${card} ${styles.stage}`}>
            <SearchPicture className="z-10 bg-bg" />
            <MapPicture route className="min-h-0 flex-1" />
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── The pictures, finished ──────────────────────────────────────────────────

/** A drawing of the search box with a medicine name in it. */
function SearchPicture({ className }: { className: string }) {
  const t = useTranslations("landing");
  return (
    <div className={`flex h-14 shrink-0 items-center gap-3 rounded-xl border border-border px-4 text-lg ${className}`}>
      <Icon name="search" className="text-primary" />
      <span className="relative font-semibold whitespace-nowrap">
        <span data-window className="block overflow-hidden">
          <span data-word className="block">
            {t("sceneMedicine")}
          </span>
        </span>
        <span data-caret className="absolute inset-0 opacity-0">
          <span className="absolute inset-y-1 -end-1 w-0.5 rounded-full bg-primary" />
        </span>
      </span>
    </div>
  );
}

const percent = (part: number, whole: number) => `${(part / whole) * 100}%`;

function MapPicture({ route = false, closeUp = false, className }: { route?: boolean; /** Only the pin, the way and the pharmacy. */ closeUp?: boolean; className: string }) {
  const t = useTranslations("landing");
  const ts = useTranslations("stock");
  const words = { in: ts("status_IN_STOCK"), low: ts("status_LOW"), out: ts("status_OUT"), unc: t("sceneUnconfirmed") };
  const view = closeUp ? CLOSE_UP : { x: 0, y: 0, ...VIEW };
  const shown = closeUp ? [TARGET] : PHARMACIES;
  const beside = `calc(${percent(16, view.width)} + 0.25rem)`; // clears the marker

  return (
    <div className={`${styles.fit} ${className}`}>
      {/* A map is the same way round in both languages. */}
      <div dir="ltr" className={styles.map}>
        <svg viewBox={`${view.x} ${view.y} ${view.width} ${view.height}`} className="absolute inset-0 size-full overflow-visible" fill="none">
          {/* The streets run past the drawing, so the card cuts them. */}
          <g className="stroke-sunken" strokeWidth={13}>
            <path d="M-400 190H880M300 -300V660M185 -300V660M300 235H880M-400 270H300M185 75H880M22 -190L100 270L146 660" />
          </g>
          {shown.filter((p) => p.tone === "in" || p.tone === "unc").map((p) => (
            <circle key={p.id} data-reach={p.id} cx={PIN.x} cy={PIN.y} r={distance(p)} className="stroke-primary/30" strokeWidth={2} vectorEffect="non-scaling-stroke" />
          ))}
          {[0, 1].map((i) => (
            <circle key={i} data-ring cx={PIN.x} cy={PIN.y} r={RING} className="stroke-primary opacity-0" strokeWidth={2} vectorEffect="non-scaling-stroke" />
          ))}
          {route && (
            <path data-route d={ROUTE} pathLength={ROUTE_LENGTH} strokeDasharray={ROUTE_LENGTH} className="stroke-primary" strokeWidth={6} strokeLinecap="round" strokeLinejoin="round" />
          )}
          {shown.map((p) => (
            <g key={p.id} transform={`translate(${p.x} ${p.y})`}>
              <circle r={13} className="fill-surface stroke-field" strokeWidth={1.5} />
              <Cross className="stroke-field" />
              <g data-answered={p.id}>
                <circle r={13.75} className="fill-primary" />
                <Cross className="stroke-on-primary" />
              </g>
              {route && p === TARGET && (
                <>
                  <g data-arrived>
                    <circle r={24} className="fill-primary/20" />
                    <circle r={16} className="fill-primary" />
                    <Cross className="stroke-on-primary" />
                  </g>
                  <g data-call>
                    <circle cx={42} r={13} className="fill-surface stroke-primary" strokeWidth={1.5} />
                    <svg x={35} y={-7} width={14} height={14} viewBox="0 0 24 24" className="text-primary">
                      <Icon name="phone" size={24} />
                    </svg>
                  </g>
                </>
              )}
            </g>
          ))}
          <g transform={`translate(${PIN.x - 24} ${PIN.y - 54})`}>
            <path d="M24 0C11 0 1 10 1 23c0 15 17 27 23 31 6-4 23-16 23-31C47 10 37 0 24 0Z" className="fill-primary stroke-surface" strokeWidth={3} paintOrder="stroke" />
            <svg x={11} y={10} width={26} height={26} viewBox="0 0 24 24" className="text-on-primary">
              <Icon name="pill" size={24} />
            </svg>
          </g>
        </svg>
        {shown.map((p) => (
          <span
            key={p.id}
            className={`absolute -translate-x-1/2 ${p.label === "above" ? "-translate-y-full" : ""}`}
            style={{
              left: percent(p.x - view.x, view.width),
              top: percent(p.y - view.y, view.height),
              [p.label === "above" ? "paddingBottom" : "paddingTop"]: beside,
            }}
          >
            <span data-answer={p.id} className="flex flex-col items-center gap-0.5">
              <StatusChip tone={p.tone}>{words[p.tone]}</StatusChip>
              {p === TARGET && (
                <span dir="auto" className="rounded-full bg-surface px-2 text-xs whitespace-nowrap text-text-2">
                  {t("exampleAgo", { hours: 1 })}
                </span>
              )}
            </span>
          </span>
        ))}
      </div>
    </div>
  );
}

function Cross({ className }: { className: string }) {
  return <path d="M-5.5 0H5.5M0 -5.5V5.5" className={className} strokeWidth={3.2} strokeLinecap="round" />;
}

// ─── The motion ──────────────────────────────────────────────────────────────

/** Reads every value now, so the first scroll has nothing to set up. */
function windBack(tl: Timeline) {
  tl.progress(1, true).progress(0, true);
}

/** Step 1: the name is typed letter by letter. The window slides in while its word stands still. */
function typing(tl: Timeline, on: Select, at: number, duration: number) {
  const [word] = on("[data-word]");
  const away = getComputedStyle(word).direction === "rtl" ? 100 : -100;
  const stops = letterStops(word);
  const ease = (p: number) => stops[Math.min(stops.length - 1, Math.floor(p * (stops.length - 1) + 1e-6))];
  tl.fromTo(on("[data-window], [data-caret]"), { xPercent: away }, { xPercent: 0, duration, ease }, at);
  tl.fromTo(word, { xPercent: -away }, { xPercent: 0, duration, ease }, at);
  tl.fromTo(on("[data-caret]"), { opacity: 1 }, { opacity: 0, duration: duration * 0.1 }, at + duration);
}

/** The share of the word that shows after each letter, from 0 to 1, measured as it is drawn. */
function letterStops(word: HTMLElement): number[] {
  const text = word.firstChild;
  if (!(text instanceof Text)) return [0, 1];
  const range = document.createRange();
  range.selectNodeContents(text);
  const whole = range.getBoundingClientRect().width || 1;
  const stops = [0];
  for (let i = 1; i <= text.length; i++) {
    range.setEnd(text, i);
    stops.push(Math.min(1, Math.max(stops[i - 1], range.getBoundingClientRect().width / whole)));
  }
  stops[text.length] = 1;
  return stops;
}

/** Step 2: rings go out from the pin, and each pharmacy answers when the first one reaches it. */
function answers(tl: Timeline, on: Select, at: number, duration: number) {
  const travel = duration * 0.8;
  const svgOrigin = `${PIN.x} ${PIN.y}`;
  on("[data-ring]").forEach((ring, i) => {
    const start = at + i * duration * 0.12;
    tl.fromTo(ring, { scale: 0.06, svgOrigin }, { scale: 1, svgOrigin, duration: travel }, start);
    tl.fromTo(ring, { opacity: 0 }, { opacity: 0.8 - i * 0.35, duration: travel * 0.12 }, start);
    tl.to(ring, { opacity: 0, duration: travel * 0.3 }, start + travel * 0.7);
  });
  const pop = duration * 0.12;
  for (const p of PHARMACIES) {
    const when = at + travel * Math.min(1, distance(p) / RING);
    tl.fromTo(on(`[data-answered="${p.id}"], [data-reach="${p.id}"]`), { opacity: 0 }, { opacity: 1, duration: pop }, when);
    tl.fromTo(on(`[data-answer="${p.id}"]`), { opacity: 0, scale: 0.86 }, { opacity: 1, scale: 1, duration: pop, ease: "power3.out" }, when);
  }
}

/** Step 3: the route draws to the pharmacy, which lights up, and then its phone. */
function route(tl: Timeline, on: Select, at: number, duration: number) {
  const line = on("[data-route]");
  tl.fromTo(line, { opacity: 0 }, { opacity: 1, duration: duration * 0.05 }, at);
  tl.fromTo(line, { strokeDashoffset: ROUTE_LENGTH }, { strokeDashoffset: 0, duration: duration * 0.65 }, at);
  const small = { opacity: 0, scale: 0.6, transformOrigin: "50% 50%" };
  const full = { opacity: 1, scale: 1, transformOrigin: "50% 50%", ease: "power3.out" };
  tl.fromTo(on("[data-arrived]"), small, { ...full, duration: duration * 0.2 }, at + duration * 0.65);
  tl.fromTo(on("[data-call]"), small, { ...full, duration: duration * 0.15 }, at + duration * 0.85);
}
