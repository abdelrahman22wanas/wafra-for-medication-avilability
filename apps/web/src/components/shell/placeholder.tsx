import { getTranslations } from "next-intl/server";
import { Icon } from "@/components/ui/icon";
import { ownerOf } from "./nav-config";

/**
 * Shown by the catch-all routes until the owner adds the real page.
 * A real page at the same path always wins over the catch-all, so owners never need to touch this.
 */
export async function OwnerPlaceholder({ path }: { path: string }) {
  const t = await getTranslations("common");
  const tn = await getTranslations("nav");
  const item = ownerOf(path);
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-3 px-6 py-24 text-center">
      <span className="inline-flex size-14 items-center justify-center rounded-2xl bg-sunken text-muted">
        <Icon name={item?.icon ?? "package"} size={26} />
      </span>
      <h1 className="text-lg font-semibold">{item ? tn(item.label) : path}</h1>
      <p className="max-w-xs text-sm text-text-2">{t("comingSoon", { owner: item?.owner ?? "the team" })}</p>
      <code className="rounded bg-sunken px-2 py-1 font-mono text-xs text-muted">{path}</code>
    </div>
  );
}
