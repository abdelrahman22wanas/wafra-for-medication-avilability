import Link from "next/link";
import { useTranslations } from "next-intl";
import { Wordmark } from "./wordmark";

export function SiteFooter({ className = "" }: { className?: string }) {
  const t = useTranslations("site");
  const ts = useTranslations("settings");
  const tn = useTranslations("nav");
  const links = [
    ["/policies/privacy", ts("privacy")],
    ["/policies/location", ts("location")],
    ["/policies/terms", ts("terms")],
    ["/admin/login", tn("portal")],
  ];
  return (
    <footer className={`border-t border-border bg-surface ${className}`}>
      <div className="mx-auto flex max-w-6xl flex-col gap-6 px-5 py-10 md:flex-row md:justify-between md:px-8">
        <div className="max-w-md">
          <span className="text-primary">
            <Wordmark />
          </span>
          <p className="mt-1 text-sm leading-relaxed text-text-2">{t("advice")}</p>
          {(
            [
              ["data", "https://github.com/mahmoudfalous/eg-drugs"],
              ["pharmacyData", "https://github.com/mahmoudfalous/eg-pharmacies"],
            ] as const
          ).map(([credit, href]) => (
            <p key={credit} className="mt-3 text-xs leading-relaxed text-text-2">
              {t.rich(credit, {
                link: (text) => (
                  <a className="underline" href={href}>
                    {text}
                  </a>
                ),
                license: (text) => (
                  <a className="underline" href="https://creativecommons.org/licenses/by/4.0/">
                    <bdi>{text}</bdi>
                  </a>
                ),
              })}
            </p>
          ))}
        </div>
        <ul className="grid content-start gap-x-10 text-sm sm:grid-cols-2">
          {links.map(([href, label]) => (
            <li key={href}>
              <Link href={href} className="inline-flex min-h-11 items-center whitespace-nowrap text-text-2 hover:text-primary hover:underline">
                {label}
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </footer>
  );
}
