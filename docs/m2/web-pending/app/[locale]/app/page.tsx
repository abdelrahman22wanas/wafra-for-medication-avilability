'use client';
import { useQueryClient } from '@tanstack/react-query';
import { useLocale, useTranslations } from 'next-intl';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { MedicineCard } from '@/components/ui/MedicineCard';
import { SearchBar } from '@/components/ui/SearchBar';
import { clearRecent, removeRecent, useCommon, useRecent } from '@/features/search/api';

export default function PatientHome() {
  const t = useTranslations('search');
  const locale = useLocale();
  const router = useRouter();
  const qc = useQueryClient();
  const [q, setQ] = useState('');
  const recent = useRecent();
  const common = useCommon();
  const go = (term: string) => term.trim() && router.push(`/${locale}/app/search?q=${encodeURIComponent(term)}`);

  return (
    <main className="mx-auto max-w-md space-y-6 p-4">
      <h1 className="text-h1 text-primary-900">{t('homeTitle')}</h1>
      <SearchBar value={q} onChange={setQ} onSubmit={() => go(q)} locale={locale} />

      <section aria-labelledby="recent">
        <div className="mb-2 flex items-center justify-between">
          <h2 id="recent" className="text-h2">{t('recent')}</h2>
          {!!recent.data?.length && (
            <button className="min-h-11 px-2 text-small text-primary-700"
              onClick={async () => { await clearRecent(); qc.invalidateQueries({ queryKey: ['recent'] }); }}>
              {t('clear')}
            </button>)}
        </div>
        {recent.isLoading && <div className="h-11 animate-pulse rounded-lg bg-primary-50" />}
        {recent.isError && <p role="alert" className="text-small">{t('error')}</p>}
        {recent.data?.length === 0 && <p className="text-small text-text-secondary">{t('noRecent')}</p>}
        <ul className="flex flex-wrap gap-2">
          {recent.data?.map((r) => (
            <li key={r.id} className="flex items-center rounded-full bg-primary-50">
              <button className="min-h-11 ps-4 pe-2 text-small" onClick={() => go(r.query)}>{r.query}</button>
              <button aria-label={t('remove')} className="min-h-11 pe-3 text-text-muted"
                onClick={async () => { await removeRecent(r.id); qc.invalidateQueries({ queryKey: ['recent'] }); }}>×</button>
            </li>))}
        </ul>
      </section>

      <section aria-labelledby="common">
        <h2 id="common" className="mb-2 text-h2">{t('common')}</h2>
        {common.isLoading && <div className="h-20 animate-pulse rounded-xl bg-primary-50" />}
        {common.isError && <p role="alert" className="text-small">{t('error')}</p>}
        <div className="space-y-3">
          {common.data?.map((m) => <MedicineCard key={m.id} m={m} locale={locale} />)}
        </div>
      </section>
    </main>
  );
}
