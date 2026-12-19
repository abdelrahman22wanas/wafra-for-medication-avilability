'use client';
import { Barcode, Search } from 'lucide-react';
import Link from 'next/link';
import { useTranslations } from 'next-intl';

export function SearchBar({ value, onChange, onSubmit, locale }: {
  value: string; onChange: (v: string) => void; onSubmit: () => void; locale: string;
}) {
  const t = useTranslations('search');
  return (
    <form role="search" onSubmit={(e) => { e.preventDefault(); onSubmit(); }}
      className="flex items-center gap-2 rounded-lg border border-border bg-surface px-3 shadow-card">
      <Search aria-hidden className="size-5 text-text-muted" />
      <input type="search" value={value} onChange={(e) => onChange(e.target.value)}
        placeholder={t('placeholder')} aria-label={t('placeholder')} dir="auto"
        className="h-12 min-w-0 flex-1 bg-transparent text-body outline-none" />
      <Link href={`/${locale}/app/scan`} aria-label={t('scan')}
        className="grid size-11 place-items-center rounded-lg text-primary-700 hover:bg-primary-50">
        <Barcode aria-hidden className="size-6" />
      </Link>
    </form>
  );
}
