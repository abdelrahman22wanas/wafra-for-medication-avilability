'use client';
import { useLocale, useTranslations } from 'next-intl';
import { useRouter, useSearchParams } from 'next/navigation';
import { useState } from 'react';
import { MedicineCard } from '@/components/ui/MedicineCard';
import { SearchBar } from '@/components/ui/SearchBar';
import { useDebounced, useSearch, useSuggest } from '@/features/search/api';

export default function SearchPage() {
  const t = useTranslations('search');
  const locale = useLocale();
  const router = useRouter();
  const params = useSearchParams();
  const submitted = params.get('q') ?? '';
  const [text, setText] = useState(submitted);
  const [inStock, setInStock] = useState(false);
  const [openNow, setOpenNow] = useState(false);
  const debounced = useDebounced(text, 300); // 300 ms debounce
  const suggest = useSuggest(debounced, locale);
  const results = useSearch(submitted, inStock, openNow);
  const submit = () => text.trim() && router.push(`/${locale}/app/search?q=${encodeURIComponent(text)}`);
  const showSuggest = text.trim().length >= 2 && text !== submitted && !!suggest.data?.length;

  return (
    <main className="mx-auto max-w-md space-y-4 p-4">
      <SearchBar value={text} onChange={setText} onSubmit={submit} locale={locale} />

      {showSuggest && (
        <ul role="listbox" className="rounded-lg border border-border bg-surface shadow-card">
          {suggest.data!.map((m) => (
            <li key={m.id} role="option" aria-selected="false">
              <button className="flex min-h-11 w-full flex-col items-start px-4 py-2 text-start hover:bg-primary-50"
                onClick={() => router.push(`/${locale}/app/medicine/${m.id}`)}>
                <span className="text-body">{locale === 'ar' ? m.nameAr : m.nameEn}</span>
                <span className="font-mono text-caption text-text-muted" dir="ltr">
                  {[m.strength, m.form, m.packSize].filter(Boolean).join(' · ')}
                </span>
              </button>
            </li>))}
        </ul>)}

      <div className="flex gap-2" role="group" aria-label={t('filters')}>
        {([['inStock', inStock, setInStock], ['openNow', openNow, setOpenNow]] as const).map(([k, v, set]) => (
          <button key={k} aria-pressed={v} onClick={() => set(!v)}
            className={`min-h-11 rounded-full border px-4 text-small ${v ? 'border-primary-700 bg-primary-100 text-primary-900' : 'border-border bg-surface'}`}>
            {v ? '✓ ' : ''}{t(k)}
          </button>))}
      </div>

      {results.isLoading && submitted && <div className="space-y-3">{[0, 1, 2].map((i) => <div key={i} className="h-24 animate-pulse rounded-xl bg-primary-50" />)}</div>}
      {results.isError && (
        <div role="alert" className="rounded-xl bg-surface p-4">
          <p>{t('error')}</p>
          <button className="mt-2 min-h-11 rounded-lg bg-primary-700 px-4 text-white" onClick={() => results.refetch()}>{t('retry')}</button>
        </div>)}
      {results.data && results.data.count === 0 && (
        <div className="rounded-xl bg-surface p-4">
          <h2 className="text-h3">{t('noResultsTitle')}</h2>
          <ul className="mt-2 list-disc ps-5 text-small text-text-secondary">
            <li>{t('tipSpelling')}</li><li>{t('tipIngredient')}</li><li>{t('tipBarcode')}</li>
          </ul>
        </div>)}
      <div className="space-y-3">
        {results.data?.results.map((m) => (
          <MedicineCard key={m.id} m={m} locale={locale}>
            {m.availability && m.availability.inStockCount > 0 && (
              <p className="mt-1 text-small text-primary-700">✓ {t('inStockAt', { count: m.availability.inStockCount })}</p>)}
          </MedicineCard>))}
      </div>
    </main>
  );
}
