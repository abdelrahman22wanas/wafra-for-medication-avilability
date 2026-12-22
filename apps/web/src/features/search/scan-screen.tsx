"use client";

import { useMutation } from "@tanstack/react-query";
import { useLocale, useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { useEffect, useEffectEvent, useRef, useState } from "react";
import { Button, Card, Input, Notice, TopBar } from "@/components/ui";
import { useErrorText } from "@/lib/use-error-text";
import { MedicineInfo } from "./medicine-card";
import { linkBarcode, resolveBarcode, useDebounced, useSuggest } from "./use-search";

/** Scan a box, or type its number when there is no camera (6.2). Unknown codes can be linked to a medicine. */
export function ScanScreen() {
  const t = useTranslations("scan");
  const tc = useTranslations("common");
  const router = useRouter();
  const errorText = useErrorText();
  const video = useRef<HTMLVideoElement>(null);
  const [manual, setManual] = useState("");
  const [cameraOk, setCameraOk] = useState(true);
  const [invalid, setInvalid] = useState(false);
  const [pick, setPick] = useState("");
  const suggest = useSuggest(useDebounced(pick), useLocale());

  const find = useMutation({
    mutationFn: resolveBarcode,
    onSuccess: (r) => {
      if (r.status === "FOUND") router.push(`/app/medicine/${r.medicine.id}`);
    },
  });
  const link = useMutation({
    mutationFn: ({ code, productId }: { code: string; productId: string }) => linkBarcode(code, productId),
    onSuccess: (_, { productId }) => router.push(`/app/medicine/${productId}`),
  });
  const unknown = find.data?.status === "UNKNOWN" ? find.data.code : null;

  function lookUp(code: string) {
    const ok = /^\d{8,14}$/.test(code);
    setInvalid(!ok);
    if (ok) find.mutate(code);
  }
  const onScan = useEffectEvent(lookUp);

  useEffect(() => {
    let stopped = false;
    let stop: (() => void) | undefined;
    void (async () => {
      try {
        const { BrowserMultiFormatReader } = await import("@zxing/browser");
        if (stopped || !video.current) return;
        const controls = await new BrowserMultiFormatReader().decodeFromVideoDevice(undefined, video.current, (result, _error, c) => {
          if (!result) return;
          c.stop();
          onScan(result.getText());
        });
        if (stopped) controls.stop();
        else stop = () => controls.stop();
      } catch {
        if (!stopped) setCameraOk(false); // no camera, or permission denied
      }
    })();
    return () => {
      stopped = true;
      stop?.();
    };
  }, []);

  return (
    <main className="flex flex-col gap-4 pb-4">
      <TopBar title={t("title")} back="/app" backLabel={tc("back")} />
      <div className="flex flex-col gap-4 px-4 md:max-w-2xl md:px-0">
        {cameraOk ? (
          <video ref={video} muted playsInline aria-label={t("camera")} className="aspect-[4/3] w-full rounded-2xl bg-sunken object-cover" />
        ) : (
          <Notice>{t("noCamera")}</Notice>
        )}
        <form
          className="flex gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            lookUp(manual.trim());
          }}
        >
          <Input
            inputMode="numeric"
            dir="ltr"
            value={manual}
            invalid={invalid}
            onChange={(e) => setManual(e.target.value)}
            placeholder={t("manual")}
            aria-label={t("manual")}
          />
          <Button type="submit" loading={find.isPending}>
            {t("find")}
          </Button>
        </form>
        {invalid && <Notice type="error">{t("invalid")}</Notice>}
        {!invalid && find.isError && <Notice type="error">{errorText(find.error)}</Notice>}

        {unknown && (
          <Card className="flex flex-col gap-3">
            <h2 className="font-semibold">{t("unknownTitle")}</h2>
            <p className="text-sm text-text-2">{t("unknownBody", { code: unknown })}</p>
            <Input value={pick} onChange={(e) => setPick(e.target.value)} placeholder={t("searchToLink")} aria-label={t("searchToLink")} />
            {link.isError && <Notice type="error">{errorText(link.error)}</Notice>}
            {suggest.isError && <Notice type="error">{errorText(suggest.error)}</Notice>}
            {suggest.data?.map((m) => (
              <button key={m.id} className="w-full" disabled={link.isPending} onClick={() => link.mutate({ code: unknown, productId: m.id })}>
                <MedicineInfo m={m} />
              </button>
            ))}
          </Card>
        )}
      </div>
    </main>
  );
}
