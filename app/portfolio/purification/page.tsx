'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { usePortfolioImport } from '@/components/layout/PortfolioImportContext';
import { usePortfolioAnalysis } from '@/components/layout/PortfolioAnalysisContext';
import { Card, StatusBadge } from '@/components/shared/ui';

const PAID_KEY = 'halal-analyzer:purification';

export default function PurificationPage() {
  const { portfolio, loading } = usePortfolioImport();
  const { analyses, loaded, analyzing } = usePortfolioAnalysis();
  const [paid, setPaid] = useState<Record<string, number>>({});

  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(PAID_KEY) || '{}') as Record<string, number>;
      setPaid(saved && typeof saved === 'object' ? saved : {});
    } catch {
      setPaid({});
    }
  }, []);

  const rows = useMemo(() => analyses.map((item) => {
    const ratio = item.data?.haramEarningsRatio ?? 0;
    const annual = item.data?.annualDividend ?? 0;
    const events = (item.data?.dividendEvents ?? []).filter((event) => {
      const year = Number(event.date.slice(0, 4));
      return year === new Date().getFullYear() - 1 || year === new Date().getFullYear();
    });
    const estimated = ratio && (events.length ? events.reduce((sum, event) => sum + event.amount, 0) : annual)
      ? item.shares * (events.length ? events.reduce((sum, event) => sum + event.amount, 0) : annual) * (ratio / 100)
      : 0;
    return { symbol: item.symbol, shares: item.shares, ratio, estimated, data: item.data };
  }), [analyses]);

  const taxYear = new Date().getFullYear();
  const total = rows.reduce((sum, row) => sum + row.estimated, 0);
  const paidAmount = paid[String(taxYear)] ?? 0;
  const outstanding = Math.max(0, total - paidAmount);

  function setPaidAmount(value: string) {
    const next = { ...paid, [String(taxYear)]: Math.max(0, Number(value) || 0) };
    setPaid(next);
    localStorage.setItem(PAID_KEY, JSON.stringify(next));
  }

  if (!loading && !portfolio?.holdings.length) {
    return (
      <div className="h-full p-4">
        <Card title="Purification" className="max-w-lg">
          <p className="mb-3 text-[14px] text-neutral-600 dark:text-neutral-300">Import a portfolio before calculating purification.</p>
          <Link href="/portfolio/import" className="inline-block rounded-lg bg-neutral-800 px-3 py-2 text-[14px] font-medium text-white dark:bg-neutral-100 dark:text-neutral-900">Import portfolio</Link>
        </Card>
      </div>
    );
  }

  return (
    <div className="h-full min-w-0 overflow-hidden px-2 pb-2 pt-14 md:p-4">
      <div className="flex h-full min-h-0 flex-col gap-4">
        <div className="flex shrink-0 flex-wrap items-center justify-between gap-3">
          <div><h1 className="text-[20px] font-bold">Purification</h1><p className="text-[13px] text-neutral-500">Estimated impermissible dividend income by holding.</p></div>
          {analyzing && <StatusBadge status="hold" label={`Analysing ${loaded}/${analyses.length}`} />}
        </div>

        <div className="shrink-0 rounded-lg border border-amber-300 bg-amber-50 p-3 text-[13px] text-amber-900 dark:border-amber-800 dark:bg-amber-950/30 dark:text-amber-200">
          This is an approximation, not a religious ruling. Verify the ratio and final amount with a qualified Shariah advisor.
        </div>

        <div className="grid shrink-0 gap-3 sm:grid-cols-3">
          <Card title={`Estimated — ${taxYear}`}><p className="text-[22px] font-bold">${total.toFixed(2)}</p></Card>
          <Card title="Paid"><label className="flex items-center gap-2"><span>$</span><input type="number" min="0" step="0.01" value={paidAmount} onChange={(event) => setPaidAmount(event.target.value)} className="w-full rounded-lg border border-neutral-300 bg-white px-2 py-1 text-[16px] dark:border-neutral-600 dark:bg-neutral-900" /></label></Card>
          <Card title="Outstanding"><p className="text-[22px] font-bold">${outstanding.toFixed(2)}</p></Card>
        </div>

        <Card title="Holding Estimates" className="min-h-0 flex-1" bodyClassName="overflow-auto">
          <div className="h-full overflow-auto rounded-lg border border-neutral-200 dark:border-neutral-700">
            <table className="w-full min-w-[680px] text-left text-[13px]">
              <thead className="sticky top-0 z-10 bg-neutral-50 dark:bg-neutral-900"><tr><th className="p-2">Symbol</th><th className="p-2">Shares</th><th className="p-2">Haram Ratio</th><th className="p-2">Annual Dividend / Share</th><th className="p-2">Estimated Purification</th></tr></thead>
              <tbody>{rows.map((row) => (
                <tr key={row.symbol} className="border-t border-neutral-200 dark:border-neutral-700">
                  <td className="p-2 font-semibold">{row.symbol}</td><td className="p-2">{row.shares.toLocaleString()}</td><td className="p-2">{row.ratio.toFixed(2)}%</td><td className="p-2">${(row.data?.annualDividend ?? 0).toFixed(2)}</td><td className="p-2 font-medium">${row.estimated.toFixed(2)}</td>
                </tr>
              ))}</tbody>
            </table>
          </div>
        </Card>
      </div>
    </div>
  );
}
