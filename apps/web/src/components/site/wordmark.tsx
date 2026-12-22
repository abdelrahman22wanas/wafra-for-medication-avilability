import Link from "next/link";
import { useTranslations } from "next-intl";
import { Icon } from "@/components/ui/icon";

/** The Wafra name and mark, used by every header. It takes the text colour around it. */
export function Wordmark({ href = "/" }: { href?: string }) {
  const t = useTranslations("meta");
  return (
    <Link href={href} className="inline-flex min-h-11 items-center gap-2 font-display text-xl font-black">
      <Icon name="pill" size={26} />
      {t("short")}
    </Link>
  );
}
