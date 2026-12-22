import { useTranslations } from "next-intl";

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

/** The coast from Sidi Abdel Rahman to Marina. The land has the page colour, so the page continues from it. */
export function CoastMap({ className = "" }: { className?: string }) {
  const t = useTranslations("places");
  return (
    <div dir="ltr" className={`relative bg-sea text-on-sea ${className}`}>
      <svg aria-hidden viewBox="0 0 1000 100" preserveAspectRatio="none" className="absolute inset-0 size-full">
        <path
          className="fill-bg"
          d="M0 14C45 16 60 21 100 23S165 21 205 27S270 36 325 36S400 35 445 40S520 51 575 52S650 56 700 60S770 59 830 55S930 57 1000 57V100H0Z"
        />
        <path
          className="fill-none stroke-road"
          strokeWidth={2}
          vectorEffect="non-scaling-stroke"
          d={`M0 30 ${PLACES.filter((p) => p.key !== "newAlamein")
            .map((p) => `L${x(p.lng) * 10} ${y(p.lat)}`)
            .join(" ")} L1000 74`}
        />
      </svg>
      <p className="absolute start-[58%] top-[14%] text-sm opacity-75">{t("sea")}</p>
      <ul aria-label={t("label")}>
        {PLACES.map((p) => (
          <li key={p.key} className="absolute" style={{ left: `${x(p.lng)}%`, top: `${y(p.lat)}%` }}>
            <span aria-hidden className="absolute -start-1.5 -top-1.5 size-3 rounded-full bg-primary ring-3 ring-bg" />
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
