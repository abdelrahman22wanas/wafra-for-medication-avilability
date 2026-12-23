/**
 * Makes a mouse wheel glide instead of jumping one notch at a time. It moves the page's real scroll position, so
 * sticky parts, links, the keyboard and the scrollbar work as usual. Touch and trackpads are smooth already and
 * are left alone. Call it inside a reduced-motion check; it returns its clean-up.
 */
export function smoothWheel(gsap: typeof import("gsap").gsap) {
  const EASE = 7; // per second: higher catches up with the wheel sooner
  let target = 0;
  let current = 0;
  let gliding = false;

  const stop = () => {
    gliding = false;
    gsap.ticker.remove(step);
  };

  function step(_time: number, elapsed: number) {
    // Something else moved the page, such as the scrollbar or a link: let it win.
    if (Math.abs(window.scrollY - current) > 2) return stop();
    // The first frame after a pause reports the whole pause, which would be a jump.
    current += (target - current) * (1 - Math.exp((-EASE * Math.min(elapsed, 34)) / 1000));
    if (Math.abs(target - current) < 0.5) current = target;
    window.scrollTo({ top: current, behavior: "instant" });
    if (current === target) stop();
  }

  function onWheel(e: WheelEvent) {
    // Browsers report a wheel notch in lines, or as a large step with a multiple of 120.
    // Trackpads send small, uneven steps, with wheelDeltaY at exactly three times deltaY.
    const notches = (e as WheelEvent & { wheelDeltaY?: number }).wheelDeltaY ?? 0;
    const mouse = e.deltaMode === WheelEvent.DOM_DELTA_LINE || (Math.abs(e.deltaY) >= 40 && notches !== 0 && notches % 120 === 0 && notches !== -3 * e.deltaY);
    if (!mouse || e.ctrlKey || e.shiftKey || e.defaultPrevented || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return stop();

    const from = gliding ? target : window.scrollY;
    const delta = e.deltaMode === WheelEvent.DOM_DELTA_LINE ? e.deltaY * 33 : e.deltaY;
    const next = gsap.utils.clamp(0, document.documentElement.scrollHeight - window.innerHeight, from + delta);
    if (next === from && !gliding) return; // already at the end of the page
    e.preventDefault();
    target = next;
    if (gliding) return;
    current = window.scrollY;
    gliding = true;
    gsap.ticker.add(step);
  }

  window.addEventListener("wheel", onWheel, { passive: false });
  window.addEventListener("keydown", stop);
  window.addEventListener("pointerdown", stop);
  return () => {
    stop();
    window.removeEventListener("wheel", onWheel);
    window.removeEventListener("keydown", stop);
    window.removeEventListener("pointerdown", stop);
  };
}
