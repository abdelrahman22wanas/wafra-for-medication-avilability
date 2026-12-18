"use client";

import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { Button, Icon } from "@/components/ui";
import { api } from "@/lib/api";

export function LogoutButton() {
  const t = useTranslations("settings");
  const router = useRouter();
  return (
    <Button
      variant="ghost"
      full
      onClick={async () => {
        await api("/auth/logout", { method: "POST" }).catch(() => {});
        router.replace("/");
        router.refresh();
      }}
    >
      <Icon name="logout" size={18} />
      {t("logout")}
    </Button>
  );
}
