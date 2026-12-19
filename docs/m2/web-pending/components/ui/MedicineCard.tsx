import Link from 'next/link';
import { Pill } from 'lucide-react';
import type { MedicineSummary } from '@wafra/shared';

export function MedicineCard({ m, locale, children }: { m: MedicineSummary; locale: string; children?: React.ReactNode }) {
  const name = locale === 'ar' ? m.nameAr : m.nameEn;
  const other = locale === 'ar' ? m.nameEn : m.nameAr;
  const meta = [m.strength, m.form, m.packSize].filter(Boolean).join(' · ');
  return (
    <Link href={`/${locale}/app/medicine/${m.id}`}
      className="flex min-h-11 items-start gap-3 rounded-xl border border-border bg-surface p-4 shadow-card focus-visible:outline-2 focus-visible:outline-primary-500">
      <Pill aria-hidden className="mt-1 size-5 shrink-0 text-primary-500" />
      <div className="min-w-0 flex-1">
        <p className="text-h3 text-primary-900">{name}</p>
        <p className="text-small text-text-secondary" dir="auto">{other}</p>
        {meta && <p className="font-mono text-caption text-text-muted" dir="ltr">{meta}</p>}
        {children}
      </div>
    </Link>
  );
}
