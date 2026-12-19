'use client';
import { useLocale, useTranslations } from 'next-intl';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { MedicineCard } from '@/components/ui/MedicineCard';
import { linkBarcode, resolveBarcode, useDebounced, useSuggest } from '@/features/search/api';

export default function ScanPage() {
  const t = useTranslations('scan');
  const locale = useLocale();
  const router = useRouter();
  const video = useRef<HTMLVideoElement>(null);
  const [manual, setManual] = useState('');
  const [unknown, setUnknown] = useState<string | null>(null);
  const [pick, setPick] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [cameraOk, setCameraOk] = useState(true);
  const suggest = useSuggest(useDebounced(pick, 300), locale);

  async function handle(code: string) {
    setError(null);
    if (!/^\d{8,14}$/.test(code)) return setError(t('invalid'));
    try {
      const r = await resolveBarcode(code);
      if (r.status === 'FOUND') router.push(`/${locale}/app/medicine/${r.medicine.id}`);
      else setUnknown(code);
    } catch { setError(t('error')); }
  }

  useEffect(() => {
    let stop: (() => void) | undefined;
    (async () => {
      try {
        const { BrowserMultiFormatReader } = await import('@zxing/browser');
        const reader = new BrowserMultiFormatReader();
        const controls = await reader.decodeFromVideoDevice(undefined, video.current!, (res) => {
          if (res) { controls.stop(); handle(res.getText()); }
        });
        stop = () => controls.stop();
      } catch { setCameraOk(false); } // permission denied or no camera: manual entry (6.2)
    })();
    return () => stop?.();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <main className="mx-auto max-w-md space-y-4 p-4">
      <h1 className="text-h1 text-primary-900">{t('title')}</h1>
      {cameraOk
        ? <video ref={video} className="aspect-[4/3] w-full rounded-xl bg-primary-900 object-cover" muted playsInline aria-label={t('camera')} />
        : <p role="status" className="rounded-xl bg-surface p-4 text-small">{t('noCamera')}</p>}

      <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); handle(manual.trim()); }}>
        <input inputMode="numeric" dir="ltr" value={manual} onChange={(e) => setManual(e.target.value)}
          placeholder={t('manual')} aria-label={t('manual')}
          className="h-12 min-w-0 flex-1 rounded-lg border border-border bg-surface px-3 font-mono" />
        <button className="min-h-11 rounded-lg bg-primary-700 px-4 text-white">{t('find')}</button>
      </form>
      {error && <p role="alert" className="text-small text-danger">{error}</p>}

      {unknown && (
        <section className="space-y-3 rounded-xl bg-surface p-4">
          <h2 className="text-h3">{t('unknownTitle')}</h2>
          <p className="text-small text-text-secondary">{t('unknownBody', { code: unknown })}</p>
          <input value={pick} onChange={(e) => setPick(e.target.value)} placeholder={t('searchToLink')}
            aria-label={t('searchToLink')} dir="auto"
            className="h-12 w-full rounded-lg border border-border px-3" />
          <div className="space-y-2">
            {suggest.data?.map((m) => (
              <button key={m.id} className="block w-full text-start"
                onClick={async () => { await linkBarcode(unknown, m.id); router.push(`/${locale}/app/medicine/${m.id}`); }}>
                <MedicineCard m={m} locale={locale} />
              </button>))}
          </div>
        </section>)}
    </main>
  );
}
