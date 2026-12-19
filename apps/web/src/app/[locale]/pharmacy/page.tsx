'use client';
import { useEffect, useState } from 'react';
import { useTranslations } from 'next-intl';
import { CheckCircle2, AlertTriangle, XCircle, WifiOff, RefreshCw } from 'lucide-react';
import { useStock } from '@/features/stock/use-stock';
import type { StockStatus } from '@/features/stock/offline-queue';

const STATUSES: { value: StockStatus; icon: typeof CheckCircle2; cls: string }[] = [
  { value: 'IN_STOCK', icon: CheckCircle2, cls: 'bg-primary-50 text-primary-900 border-primary-500' },
  { value: 'LOW', icon: AlertTriangle, cls: 'bg-surface text-text border-border' },
  { value: 'OUT', icon: XCircle, cls: 'bg-surface text-text border-border' },
];

export default function PharmacyStockPage() {
  const t = useTranslations('stock');
  const [q, setQ] = useState('');
  const [debounced, setDebounced] = useState('');
  const [openId, setOpenId] = useState<string | null>(null); // tap 1: pick the medicine
  const s = useStock(debounced);

  useEffect(() => { const id = setTimeout(() => setDebounced(q.trim()), 300); return () => clearTimeout(id); }, [q]);

  // Undo toast: visible for 4 seconds (17.2)
  useEffect(() => {
    if (!s.lastUpdateId) return;
    const id = setTimeout(s.clearUndo, 4000);
    return () => clearTimeout(id);
  }, [s.lastUpdateId]); // eslint-disable-line react-hooks/exhaustive-deps

  const rows: any[] = q ? (s.items.data ?? []) : (s.recent.data ?? []).map((r: any) => ({
    product: r.product, status: r.status, confirmedAt: r.confirmedAt,
  }));

  return (
    <main className="mx-auto max-w-md p-4 pb-24 bg-bg text-text min-h-dvh">
      {!s.online && (
        <div role="status" className="mb-3 flex items-center gap-2 rounded-lg bg-primary-100 p-3 text-primary-900">
          <WifiOff size={18} aria-hidden /> {t('offlineBanner')}
        </div>
      )}
      <div className="mb-3 flex items-center justify-between text-small text-text-secondary">
        <span className="flex items-center gap-1">
          <RefreshCw size={14} aria-hidden /> {s.pending > 0 ? t('pendingSync', { count: s.pending }) : t('synced')}
        </span>
      </div>

      <input
        value={q} onChange={(e) => setQ(e.target.value)} placeholder={t('searchPlaceholder')}
        className="h-12 w-full rounded-lg border border-border bg-surface px-4"
        aria-label={t('searchPlaceholder')}
      />

      <h2 className="mt-6 mb-2 text-h3">{q ? t('results') : t('recent')}</h2>
      {s.items.isLoading && <p className="text-text-muted">{t('loading')}</p>}
      {s.items.isError && <p role="alert">{t('error')}</p>}
      {rows.length === 0 && !s.items.isLoading && <p className="text-text-muted">{t('empty')}</p>}

      <ul className="space-y-3">
        {rows.map((r) => {
          const p = r.product;
          const open = openId === p.id;
          return (
            <li key={p.id} className="rounded-xl border border-border bg-surface p-4">
              <button className="min-h-11 w-full text-start" onClick={() => setOpenId(open ? null : p.id)}>
                <div className="text-h3">{p.tradeNameAr ?? p.tradeNameEn}</div>
                <div className="text-small text-text-secondary">
                  {r.status ? t(`status.${r.status}`) : t('status.NONE')}
                </div>
              </button>
              {open && (
                <div className="mt-3 flex flex-wrap gap-2">
                  {STATUSES.map(({ value, icon: Icon, cls }) => (
                    <button
                      key={value}
                      className={`flex min-h-11 min-w-11 items-center gap-2 rounded-lg border px-3 ${cls}`}
                      onClick={() => { s.setStatus.mutate({ productId: p.id, status: value }); setOpenId(null); }} // tap 2
                    >
                      <Icon size={18} aria-hidden /> {t(`status.${value}`)}
                    </button>
                  ))}
                  {r.status && (
                    <button
                      className="min-h-11 rounded-lg border border-border px-3"
                      onClick={() => s.confirm.mutate(p.id)}
                    >
                      {t('confirm')}
                    </button>
                  )}
                </div>
              )}
            </li>
          );
        })}
      </ul>

      {s.lastUpdateId && (
        <div role="status" className="fixed inset-x-4 bottom-20 mx-auto flex max-w-md items-center justify-between rounded-xl bg-primary-900 p-3 text-white shadow">
          <span>{t('updated')}</span>
          <button className="min-h-11 px-3 font-semibold underline" onClick={() => s.undo.mutate(s.lastUpdateId!)}>
            {t('undo')}
          </button>
        </div>
      )}
    </main>
  );
}
