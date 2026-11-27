'use client';

import { useMemo } from 'react';
import Link from 'next/link';
import { usePortfolioImport } from '@/components/layout/PortfolioImportContext';
import { usePortfolioAnalysis } from '@/components/layout/PortfolioAnalysisContext';
import { Card, StatusBadge } from '@/components/shared/ui';

export default function IncomePage() {
  const { portfolio, loading } = usePortfolioImport();
  const { analyses, loaded, analyzing } = usePortfolioAnalysis();

  const rows = useMemo(() => analyses.map((item) => {
    const annualPerShare = item.data?.annualDividend ?? 0;
    const currentIncome = item.shares * annualPerShare;
    const growth = item.data?.dividendCAGR5Y;
    const projectedIncome = Number.isFinite(growth)
      ? currentIncome * Math.pow(1 + (growth ?? 0) / 100, 5)
      : currentIncome;
    return { ...item, annualPerShare, currentIncome, growth: growth ?? 0, projectedIncome };
  }), [analyses]);

  const currentIncome = rows.reduce((sum, row) => sum + row.currentIncome, 0);
  const projectedIncome = rows.reduce((sum, row) => sum + row.projectedIncome, 0);
  const portfolioGrowth = currentIncome > 0 ? ((projectedIncome / currentIncome) ** (1 / 5) - 1) * 100 : 0;

  const calendar = useMemo(() => {
    const months = new Map<number, { income: number; symbols: string[] }>();
    for (let month = 1; month <= 12; month++) months.set(month, { income: 0, symbols: [] });
    for (const row of rows) {
      for (const event of row.data?.dividendEvents ?? []) {
        const date = new Date(`${event.date}T00:00:00`);
        if (Number.isNaN(date.getTime())) continue;
        const month = date.getMonth() + 1;
        const entry = months.get(month)!;
        entry.income += row.shares * event.amount;
        if (!entry.symbols.includes(row.symbol)) entry.symbols.push(row.symbol);
      }
    }
    return [...months.entries()].filter(([, value]) => value.income > 0 || value.symbols.length);
  }, [rows]);

  const draggers = [...rows].filter((row) => row.data).sort((a, b) => (a.growth ?? 0) - (b.growth ?? 0)).slice(0, 5);

  if (!loading && !portfolio?.holdings.length) {
    return (
      <div className="h-full p-4">
        <Card title="Income & Growth" className="max-w-lg">
          <p className="mb-3 text-[14px] text-neutral-600 dark:text-neutral-300">Import a portfolio before analysing dividend income.</p>
          <Link href="/portfolio/import" className="inline-block rounded-lg bg-neutral-800 px-3 py-2 text-[14px] font-medium text-white dark:bg-neutral-100 dark:text-neutral-900">Import portfolio</Link>
        </Card>
      </div>
    );
  }

  return (
    <div className="h-full min-w-0 overflow-hidden px-2 pb-2 pt-14 md:p-4">
      <div className="flex h-full min-h-0 flex-col gap-4">
        <div className="flex shrink-0 flex-wrap items-center justify-between gap-3"><div><h1 className="text-[20px] font-bold">Income & Growth</h1><p className="text-[13px] text-neutral-500">Projected portfolio dividend income and payment timing.</p></div>{analyzing && <StatusBadge status="hold" label={`Analysing ${loaded}/${analyses.length}`} />}</div>

        <div className="grid shrink-0 gap-3 sm:grid-cols-3">
          <Card title="Current Annual Income"><p className="text-[22px] font-bold">${currentIncome.toLocaleString(undefined, { maximumFractionDigits: 2 })}</p></Card>
          <Card title="Projected in 5 Years"><p className="text-[22px] font-bold">${projectedIncome.toLocaleString(undefined, { maximumFractionDigits: 2 })}</p></Card>
          <Card title="Portfolio Growth CAGR"><p className="text-[22px] font-bold">{portfolioGrowth.toFixed(1)}%</p></Card>
        </div>

        <div className="grid shrink-0 gap-4 xl:grid-cols-2">
          <Card title="Income Calendar" bodyClassName="max-h-40 overflow-y-auto">
            {calendar.length ? <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">{calendar.map(([month, value]) => (
              <div key={month} className="rounded-lg border border-neutral-200 p-2 dark:border-neutral-700"><p className="text-[12px] font-semibold">{new Date(2026, month - 1).toLocaleString(undefined, { month: 'short' })}</p><p className="text-[14px] font-bold">${value.income.toFixed(2)}</p><p className="truncate text-[12px] text-neutral-500">{value.symbols.join(', ')}</p></div>
            ))}</div> : <p className="text-[13px] text-neutral-500">No dated dividend events available yet.</p>}
          </Card>
          <Card title="Growth Draggers" bodyClassName="max-h-40 overflow-y-auto">
            <div className="space-y-1">{draggers.map((row) => (
              <div key={row.symbol} className="flex items-center justify-between border-t border-neutral-100 py-2 first:border-0"><div><p className="font-semibold">{row.symbol}</p><p className="text-[12px] text-neutral-500">{row.data?.dividendStatus || 'Unknown'} dividend quality</p></div><span className="font-medium">{Number.isFinite(row.growth) ? `${row.growth.toFixed(1)}%` : '—'}</span></div>
            ))}</div>
          </Card>
        </div>

        <Card title="Holding Income" className="min-h-0 flex-1" bodyClassName="overflow-auto">
          <div className="h-full overflow-auto rounded-lg border border-neutral-200 dark:border-neutral-700">
            <table className="w-full min-w-[700px] text-left text-[13px]"><thead className="sticky top-0 z-10 bg-neutral-50 dark:bg-neutral-900"><tr><th className="p-2">Symbol</th><th className="p-2">Shares</th><th className="p-2">Annual / Share</th><th className="p-2">Current Income</th><th className="p-2">5Y CAGR</th><th className="p-2">Projected 5Y</th></tr></thead><tbody>{rows.sort((a, b) => b.currentIncome - a.currentIncome).map((row) => (
              <tr key={row.symbol} className="border-t border-neutral-200 dark:border-neutral-700"><td className="p-2 font-semibold">{row.symbol}</td><td className="p-2">{row.shares.toLocaleString()}</td><td className="p-2">${row.annualPerShare.toFixed(2)}</td><td className="p-2 font-medium">${row.currentIncome.toFixed(2)}</td><td className="p-2">{Number.isFinite(row.growth) ? `${row.growth.toFixed(1)}%` : '—'}</td><td className="p-2">${row.projectedIncome.toFixed(2)}</td></tr>
            ))}</tbody></table>
          </div>
        </Card>
      </div>
    </div>
  );
}
