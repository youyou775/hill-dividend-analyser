'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { usePortfolioImport } from '@/components/layout/PortfolioImportContext';
import { Card, StatusBadge } from '@/components/shared/ui';
import type { StockData } from '@/lib/6.types/types';

interface HoldingAnalysis {
  symbol: string;
  shares: number;
  marketValue: number;
  data: StockData | null;
  error?: string;
}

function marketCapTier(marketCap: number): string {
  if (!marketCap) return 'Unknown';
  if (marketCap >= 200_000_000_000) return 'Mega';
  if (marketCap >= 10_000_000_000) return 'Large';
  if (marketCap >= 2_000_000_000) return 'Mid';
  return 'Small';
}

async function runWithConcurrency<T>(items: T[], concurrency: number, task: (item: T) => Promise<void>) {
  let index = 0;
  async function worker() {
    while (index < items.length) {
      const current = index++;
      await task(items[current]);
      await new Promise((resolve) => setTimeout(resolve, 150));
    }
  }
  await Promise.all(Array.from({ length: Math.min(concurrency, items.length) }, () => worker()));
}

export default function DiversificationPage() {
  const { portfolio, loading } = usePortfolioImport();
  const [analyses, setAnalyses] = useState<HoldingAnalysis[]>([]);
  const [loaded, setLoaded] = useState(0);
  const [analyzing, setAnalyzing] = useState(false);

  useEffect(() => {
    if (!portfolio?.holdings.length) {
      setAnalyses([]);
      setLoaded(0);
      return;
    }

    let cancelled = false;
    setAnalyzing(true);
    setLoaded(0);

    const unique = portfolio.holdings.reduce((map, holding) => {
      const current = map.get(holding.symbol);
      if (current) {
        map.set(holding.symbol, { ...current, shares: current.shares + holding.shares, marketValue: current.marketValue + holding.marketValue });
      } else {
        map.set(holding.symbol, { symbol: holding.symbol, shares: holding.shares, marketValue: holding.marketValue, data: null });
      }
      return map;
    }, new Map<string, HoldingAnalysis>());

    const initial = [...unique.values()].sort((a, b) => b.marketValue - a.marketValue);
    setAnalyses(initial);

    void runWithConcurrency(initial, 3, async (item) => {
      if (cancelled) return;
      try {
        const response = await fetch(`/api/stock/${encodeURIComponent(item.symbol)}`);
        const json = await response.json();
        if (!response.ok) throw new Error(json.error || 'Could not load stock data');
        if (!cancelled) {
          setAnalyses((current) => current.map((entry) => entry.symbol === item.symbol ? { ...entry, data: json.data as StockData } : entry));
        }
      } catch (error) {
        if (!cancelled) {
          setAnalyses((current) => current.map((entry) => entry.symbol === item.symbol ? { ...entry, error: error instanceof Error ? error.message : 'Could not load stock data' } : entry));
        }
      } finally {
        if (!cancelled) setLoaded((count) => count + 1);
      }
    }).finally(() => {
      if (!cancelled) setAnalyzing(false);
    });

    return () => { cancelled = true; };
  }, [portfolio]);

  const portfolioValue = useMemo(() => {
    return analyses.reduce((sum, item) => {
      const value = item.data?.currentPrice ? item.shares * item.data.currentPrice : item.marketValue;
      return sum + value;
    }, 0);
  }, [analyses]);

  const allocation = useMemo(() => {
    const sectorMap = new Map<string, number>();
    const industryMap = new Map<string, number>();
    const capMap = new Map<string, number>();
    const countryMap = new Map<string, number>();

    for (const item of analyses) {
      const value = item.data?.currentPrice ? item.shares * item.data.currentPrice : item.marketValue;
      if (!value) continue;
      const sector = item.data?.sector || 'Unknown';
      const industry = item.data?.industry || 'Unknown';
      const cap = marketCapTier(item.data?.marketCap ?? 0);
      const country = item.data?.country || 'Unknown';
      sectorMap.set(sector, (sectorMap.get(sector) ?? 0) + value);
      industryMap.set(industry, (industryMap.get(industry) ?? 0) + value);
      capMap.set(cap, (capMap.get(cap) ?? 0) + value);
      countryMap.set(country, (countryMap.get(country) ?? 0) + value);
    }

    const toRows = (map: Map<string, number>) => [...map.entries()].sort((a, b) => b[1] - a[1]).map(([name, value]) => ({ name, value, percent: portfolioValue ? value / portfolioValue * 100 : 0 }));
    return { sectors: toRows(sectorMap), industries: toRows(industryMap), caps: toRows(capMap), countries: toRows(countryMap) };
  }, [analyses, portfolioValue]);

  const largestHolding = [...analyses].sort((a, b) => {
    const av = a.data?.currentPrice ? a.shares * a.data.currentPrice : a.marketValue;
    const bv = b.data?.currentPrice ? b.shares * b.data.currentPrice : b.marketValue;
    return bv - av;
  })[0];
  const largestHoldingValue = largestHolding?.data?.currentPrice ? largestHolding.shares * largestHolding.data.currentPrice : largestHolding?.marketValue ?? 0;
  const largestHoldingPercent = portfolioValue ? largestHoldingValue / portfolioValue * 100 : 0;

  if (!loading && !portfolio?.holdings.length) {
    return (
      <div className="h-full p-4">
        <Card title="Portfolio Diversification" className="max-w-lg">
          <p className="mb-3 text-[14px] text-neutral-600 dark:text-neutral-300">Import a Schwab positions export before analysing diversification.</p>
          <Link href="/portfolio/import" className="inline-block rounded-lg bg-neutral-800 px-3 py-2 text-[14px] font-medium text-white dark:bg-neutral-100 dark:text-neutral-900">Import portfolio</Link>
        </Card>
      </div>
    );
  }

  return (
    <div className="h-full min-w-0 overflow-hidden px-2 pb-2 pt-14 md:p-4">
      <div className="flex h-full min-h-0 flex-col gap-4">
        <div className="min-h-full min-w-0 overflow-y-auto px-2 pb-4 pt-14 md:h-full md:overflow-hidden md:p-4">
          <div className="flex min-h-0 flex-col gap-4 md:h-full">
            <div className="flex shrink-0 flex-wrap items-center justify-between gap-3">
              <div>
                <h1 className="text-[20px] font-bold">Portfolio Diversification</h1>
                <p className="text-[13px] text-neutral-500">Sector, industry, size, geography, and concentration analysis.</p>
              </div>
              {analyzing && <StatusBadge status="hold" label={`Analysing ${loaded}/${analyses.length}`} />}
            </div>

            <div className="grid shrink-0 gap-3 sm:grid-cols-2 xl:grid-cols-4">
              <Card title="Portfolio Value"><p className="text-[22px] font-bold">${portfolioValue.toLocaleString(undefined, { maximumFractionDigits: 2 })}</p></Card>
              <Card title="Positions"><p className="text-[22px] font-bold">{analyses.length}</p></Card>
              <Card title="Largest Holding"><p className="text-[22px] font-bold">{largestHolding?.symbol ?? '—'}</p><p className="text-[13px] text-neutral-500">{largestHoldingPercent.toFixed(1)}%</p></Card>
              <Card title="Concentration"><StatusBadge status={largestHoldingPercent > 25 ? 'noncompliant' : largestHoldingPercent > 15 ? 'mixed' : 'compliant'} label={largestHoldingPercent > 25 ? 'High' : largestHoldingPercent > 15 ? 'Moderate' : 'Low'} /></Card>
            </div>

            <div className="grid min-h-0 shrink-0 gap-4 xl:grid-cols-2">
              <Card title="Sector Allocation" bodyClassName="max-h-40 overflow-y-auto">
                <AllocationRows rows={allocation.sectors} />
              </Card>
              <Card title="Industry Allocation" bodyClassName="max-h-40 overflow-y-auto">
                <AllocationRows rows={allocation.industries} />
              </Card>
              <Card title="Market-Cap Tier" bodyClassName="max-h-40 overflow-y-auto">
                <AllocationRows rows={allocation.caps} />
              </Card>
              <Card title="Geographic Exposure" bodyClassName="max-h-40 overflow-y-auto">
                <AllocationRows rows={allocation.countries} />
              </Card>
            </div>

            <Card title="Holdings" className="min-h-0 flex-1" bodyClassName="overflow-auto">
              <div className="h-full overflow-auto rounded-lg border border-neutral-200 dark:border-neutral-700">
                <table className="w-full min-w-[760px] text-left text-[13px]">
                  <thead className="sticky top-0 z-10 bg-neutral-50 dark:bg-neutral-900">
                    <tr>
                      <th className="p-2">Symbol</th>
                      <th className="p-2">Shares</th>
                      <th className="p-2">Allocation</th>
                      <th className="p-2">Sector</th>
                      <th className="p-2">Industry</th>
                      <th className="p-2">Market Cap</th>
                      <th className="p-2">Halal</th>
                    </tr>
                  </thead>
                  <tbody>
                    {[...analyses].sort((a, b) => {
                      const av = a.data?.currentPrice ? a.shares * a.data.currentPrice : a.marketValue;
                      const bv = b.data?.currentPrice ? b.shares * b.data.currentPrice : b.marketValue;
                      return bv - av;
                    }).map((item) => {
                      const value = item.data?.currentPrice ? item.shares * item.data.currentPrice : item.marketValue;
                      const percent = portfolioValue ? value / portfolioValue * 100 : 0;
                      return (
                        <tr key={item.symbol} className="border-t border-neutral-200 dark:border-neutral-700">
                          <td className="p-2 font-semibold">{item.symbol}</td>
                          <td className="p-2">{item.shares.toLocaleString()}</td>
                          <td className="p-2">{percent.toFixed(1)}%</td>
                          <td className="p-2">{item.data?.sector || (item.error ? 'Unavailable' : 'Loading')}</td>
                          <td className="p-2">{item.data?.industry || '—'}</td>
                          <td className="p-2">{item.data?.marketCap ? formatMarketCap(item.data.marketCap) : '—'}</td>
                          <td className="p-2">{item.data ? <StatusBadge status={item.data.isHalalCompliant ? 'compliant' : 'noncompliant'} label={item.data.isHalalCompliant ? 'Compliant' : 'Review'} /> : '—'}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}

function AllocationRows({ rows }: { rows: { name: string; value: number; percent: number }[] }) {
  if (!rows.length) return <p className="text-[13px] text-neutral-500">No allocation data yet.</p>;
  return (
    <div className="space-y-2">
      {rows.map((row) => (
        <div key={row.name}>
          <div className="mb-1 flex justify-between gap-3 text-[13px]"><span className="truncate">{row.name}</span><span className="shrink-0 font-medium">{row.percent.toFixed(1)}%</span></div>
          <div className="h-2 overflow-hidden rounded-full bg-neutral-100 dark:bg-neutral-700"><div className="h-full rounded-full bg-neutral-700 dark:bg-neutral-300" style={{ width: `${Math.min(row.percent, 100)}%` }} /></div>
        </div>
      ))}
    </div>
  );
}

function formatMarketCap(value: number): string {
  if (value >= 1_000_000_000) return `$${(value / 1_000_000_000).toFixed(2)}B`;
  if (value >= 1_000_000) return `$${(value / 1_000_000).toFixed(2)}M`;
  return `$${value.toFixed(2)}K`;
}
