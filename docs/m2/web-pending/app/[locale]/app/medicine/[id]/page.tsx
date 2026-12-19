'use client';
import { useLocale, useTranslations } from 'next-intl';
import { useParams } from 'next/navigation';
import { Info, ShieldAlert } from 'lucide-react';
import { useMedicine } from '@/features/search/api';

export default function MedicinePage() {
  const { id } = useParams<{ id: string }>();
  const t = useTranslations('medicine');
  const locale = useLocale();
  const { data: m, isLoading, isError, refetch } = useMedicine(id);

  if (isLoading) return <main className="space-y-3 p-4"><div className="h-32 animate-pulse rounded-xl bg-primary-50" /></main>;
  if (isError || !m) return (
    <main className="p-4"><div role="alert" className="rounded-xl bg-surface p-4">
      <p>{t('error')}</p>
      <button className="mt-2 min-h-11 rounded-lg bg-primary-700 px-4 text-white" onClick={() => refetch()}>{t('retry')}</button>
    </div></main>);

  const facts: [string, string | null][] = [
    [t('strength'), m.strength], [t('form'), m.form], [t('packSize'), m.packSize],
    [t('ingredients'), m.activeIngredients.join(', ') || null], [t('barcode'), m.barcode],
  ];
  return (
    <main className="mx-auto max-w-md space-y-4 p-4">
      <header>
        <h1 className="text-h1 text-primary-900">{locale === 'ar' ? m.nameAr : m.nameEn}</h1>
        <p className="text-small text-text-secondary" dir="auto">{locale === 'ar' ? m.nameEn : m.nameAr}</p>
      </header>

      {m.prescriptionNotice && (
        <div role="note" className="flex gap-3 rounded-xl border border-border bg-surface p-4">
          <ShieldAlert aria-hidden className="size-5 shrink-0 text-primary-700" />
          <p className="text-small"><strong>{t('rxWord')}: </strong>{t('prescriptionRequired')}</p>
        </div>)}

      <dl className="divide-y divide-border rounded-xl border border-border bg-surface">
        {facts.filter(([, v]) => v).map(([k, v]) => (
          <div key={k} className="flex justify-between gap-4 px-4 py-3">
            <dt className="text-small text-text-secondary">{k}</dt>
            <dd className="font-mono text-small" dir="ltr">{v}</dd>
          </div>))}
        {m.referencePrice && (
          <div className="flex justify-between gap-4 px-4 py-3">
            <dt className="text-small text-text-secondary">{t('referencePrice')}</dt>
            <dd className="font-mono text-small" dir="ltr">{(m.referencePrice.amountPiastres / 100).toFixed(2)} EGP</dd>
          </div>)}
      </dl>
      <p className="flex gap-2 text-caption text-text-muted"><Info aria-hidden className="size-4 shrink-0" />{t('priceNotice')}</p>

      {/* Slots owned by other members (cross-service integration, days 11 to 13) */}
      <section id="slot-availability" aria-label={t('availability')} />   {/* M4 */}
      <section id="slot-alternatives" aria-label={t('alternatives')} />   {/* M3 */}
      <section id="slot-follow" aria-label={t('follow')} />               {/* M5 */}
    </main>
  );
}
