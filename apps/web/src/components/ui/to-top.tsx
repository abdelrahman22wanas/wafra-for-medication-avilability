"use client";

import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { Icon } from "./icon";

/** Appears after two screens of scrolling on long lists. The page's own scroll style decides whether it glides or jumps. */
export function ToTop() {
  const t = useTranslations("common");
  const [show, setShow] = useState(false);
  useEffect(() => {
    const onScroll = () => setShow(window.scrollY > window.innerHeight * 2);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);
  return (
    <button
      type="button"
      aria-label={t("toTop")}
      onClick={() => window.scrollTo({ top: 0 })}
      className={`fixed end-4 bottom-24 z-20 inline-flex size-12 items-center justify-center rounded-full border border-field bg-surface text-text hover:bg-primary-tint motion-safe:transition motion-safe:duration-200 md:end-8 md:bottom-8 ${
        show ? "" : "invisible translate-y-3 opacity-0"
      }`}
    >
      <Icon name="chevron-left" className="rotate-90 rtl:-rotate-90" />
    </button>
  );
}
