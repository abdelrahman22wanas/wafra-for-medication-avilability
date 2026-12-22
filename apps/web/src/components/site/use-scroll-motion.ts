"use client";

import { type RefObject, useEffect, useEffectEvent } from "react";

type Gsap = typeof import("gsap").gsap;
type Trigger = typeof import("gsap/ScrollTrigger").ScrollTrigger;

/**
 * Runs GSAP scroll animations inside `scope`. GSAP is fetched after the page is on screen, so it never delays it,
 * and everything is undone when the component goes away. Without it the page is complete, only still.
 */
export function useScrollMotion(scope: RefObject<HTMLElement | null>, setup: (gsap: Gsap, ScrollTrigger: Trigger) => void) {
  const run = useEffectEvent(setup);
  useEffect(() => {
    let context: gsap.Context | undefined;
    let gone = false;
    void Promise.all([import("gsap"), import("gsap/ScrollTrigger")])
      .then(([{ gsap }, { ScrollTrigger }]) => {
        if (gone || !scope.current) return;
        gsap.registerPlugin(ScrollTrigger);
        context = gsap.context(() => run(gsap, ScrollTrigger), scope.current);
      })
      .catch(() => {}); // offline: the page stays still
    return () => {
      gone = true;
      context?.revert();
    };
  }, [scope]);
}
