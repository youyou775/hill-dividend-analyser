import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';
import { Card, StatusBadge, SCORE_LABELS } from '../../shared/ui';
import type { ScoreStatus } from '@/lib/6.types/types';

export function TabSummaryCard({
  title,
  status,
  takeaway,
  stats,
  href,
}: {
  title: string;
  status: ScoreStatus;
  takeaway: string;
  stats: { label: string; value: string; hint?: string; ok?: boolean }[];
  href: string;
}) {
  return (
    <Card className="!p-3 transition-shadow duration-200 hover:shadow-[0_10px_28px_rgba(18,35,28,0.09)]">
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-[13px] font-bold tracking-[-0.01em]">{title}</h3>
        <StatusBadge status={status} label={SCORE_LABELS[status]} />
      </div>
      <p className="mt-1.5 text-[12px] leading-snug text-neutral-500 dark:text-neutral-400">{takeaway}</p>
      <div className="mt-2 space-y-0.5">
        {stats.map((s) => (
          <div key={s.label} className="flex items-center justify-between gap-2 text-[12px]">
            <span className="text-neutral-400">{s.label}</span>
            <span className="font-semibold text-neutral-800 dark:text-neutral-200">{s.value}</span>
            {s.hint !== undefined && s.ok !== undefined && (
              <span className={`shrink-0 text-[10px] font-semibold ${s.ok ? 'text-emerald-600 dark:text-emerald-400' : 'text-red-500 dark:text-red-400'}`}>{s.hint}</span>
            )}
          </div>
        ))}
      </div>
      <Link
        href={href}
        className="mt-2 flex items-center justify-end gap-1 text-[11px] font-semibold text-emerald-700 transition hover:text-emerald-900 dark:text-emerald-400 dark:hover:text-emerald-300"
      >
        View details <ArrowUpRight size={12} />
      </Link>
    </Card>
  );
}
