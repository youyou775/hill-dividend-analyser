import type { ReactNode } from 'react';
import { ArrowUp, ArrowDown } from 'lucide-react';
import type { ScoreStatus } from '@/lib/6.types/types';
import { isMissing } from '@/lib/5.utils/utils';

export const SCORE_LABELS: Record<ScoreStatus, string> = { healthy: 'Healthy', mixed: 'Mixed', poor: 'Poor' };

export function Card({
  title,
  className,
  bodyClassName,
  children,
}: {
  title?: string;
  className?: string;
  bodyClassName?: string;
  children: ReactNode;
}) {
  return (
    <div
      className={`flex h-full flex-col rounded-[18px] border border-[#e2e6e2] bg-white/95 p-3 shadow-[0_1px_2px_rgba(18,35,28,0.02),0_8px_24px_rgba(18,35,28,0.055)] dark:border-neutral-700/80 dark:bg-neutral-800/95 ${className ?? ''}`}
    >
      {title && (
        <h2 className="mb-2 shrink-0 text-[15px] font-semibold tracking-[-0.01em] text-neutral-800 dark:text-neutral-100">
          {title}
        </h2>
      )}
      <div className={`min-h-0 flex-1 ${bodyClassName ?? ''}`}>{children}</div>
    </div>
  );
}

type Status = 'compliant' | 'noncompliant' | 'healthy' | 'mixed' | 'poor' | 'buy' | 'hold' | 'sell';

const STATUS_STYLES: Record<Status, string> = {
  compliant: 'border border-emerald-200/70 bg-emerald-50 text-emerald-700 dark:border-emerald-800/60 dark:bg-emerald-950/50 dark:text-emerald-300',
  healthy: 'border border-emerald-200/70 bg-emerald-50 text-emerald-700 dark:border-emerald-800/60 dark:bg-emerald-950/50 dark:text-emerald-300',
  buy: 'border border-emerald-200/70 bg-emerald-50 text-emerald-700 dark:border-emerald-800/60 dark:bg-emerald-950/50 dark:text-emerald-300',
  noncompliant: 'border border-red-200/70 bg-red-50 text-red-700 dark:border-red-800/60 dark:bg-red-950/40 dark:text-red-300',
  poor: 'border border-red-200/70 bg-red-50 text-red-700 dark:border-red-800/60 dark:bg-red-950/40 dark:text-red-300',
  sell: 'border border-red-200/70 bg-red-50 text-red-700 dark:border-red-800/60 dark:bg-red-950/40 dark:text-red-300',
  mixed: 'border border-amber-200/70 bg-amber-50 text-amber-700 dark:border-amber-800/60 dark:bg-amber-950/40 dark:text-amber-300',
  hold: 'border border-amber-200/70 bg-amber-50 text-amber-700 dark:border-amber-800/60 dark:bg-amber-950/40 dark:text-amber-300',
};

export function StatusBadge({ status, label }: { status: Status; label: string }) {
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-1 text-[11px] font-semibold whitespace-nowrap ${STATUS_STYLES[status]}`}
    >
      {label}
    </span>
  );
}

export function ScoredRow({ label, value, hint, ok }: { label: string; value: string; hint?: string; ok?: boolean }) {
  const unavailable = value === '—';
  return (
    <div className="flex items-center justify-between gap-2 border-t border-[#edf0ed] py-1.5 first:border-0 first:pt-0 dark:border-neutral-800">
      <span className="text-neutral-500 dark:text-neutral-400">{label}</span>
      <span className="font-semibold tracking-[-0.01em]">{value}</span>
      {unavailable ? (
        <span className="shrink-0 text-[12px] text-neutral-400">N/A</span>
      ) : (
        hint !== undefined &&
        ok !== undefined && <span className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold ${ok ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300' : 'bg-red-50 text-red-700 dark:bg-red-950/40 dark:text-red-300'}`}>{hint}</span>
      )}
    </div>
  );
}

export function Delta({ value, suffix = '%' }: { value: number | null | undefined; suffix?: string }) {
  if (isMissing(value)) {
    return <span className="text-[12px] text-neutral-400">N/A</span>;
  }
  const positive = value >= 0;
  return (
    <span className={`inline-flex items-center gap-0.5 text-[12px] font-semibold ${positive ? 'text-emerald-600 dark:text-emerald-400' : 'text-red-500 dark:text-red-400'}`}>
      {positive ? <ArrowUp size={10} /> : <ArrowDown size={10} />}
      {Math.abs(value).toFixed(1)}
      {suffix}
    </span>
  );
}
