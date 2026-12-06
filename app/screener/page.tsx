'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { Card, StatusBadge } from '@/components/shared/ui';
import type { ScreenerCandidate } from '@/app/api/screener/route';

interface ScreenerResponse {
  candidates: ScreenerCandidate[];
  scanned: number;
  failed: number;
  universe: number;
  cached: boolean;
  expiresAt: number;
}

export default function ScreenerPage() {
  const [result, setResult] = useState<ScreenerResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const runScreen = useCallback(async (refresh = false) => {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch(`/api/screener${refresh ? '?refresh=1' : ''}`, { cache: 'no-store' });
      const json = await response.json();
      if (!response.ok) throw new Error(json.error || 'Could not run screener');
      setResult(json as ScreenerResponse);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Could not run screener');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void runScreen(); }, [runScreen]);

  return (
    <div className="flex h-full min-w-0 flex-col overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-3 p-4">
        <div>
          <h1 className="text-[20px] font-bold">Top 10 Discounted Stocks</h1>
          <p className="text-[13px] text-neutral-500">Curated halal-compliant, positive-dividend-growth candidates below estimated fair value.</p>
        </div>
        <button type="button" onClick={() => void runScreen(true)} disabled={loading} className="rounded-lg bg-neutral-800 px-3 py-2 text-[14px] font-medium text-white disabled:opacity-50 dark:bg-neutral-100 dark:text-neutral-900">
          {loading ? 'Scanning...' : 'Refresh Screen'}
        </button>
      </div>

      <div className="flex-1 overflow-auto p-4">
        {error && <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-[13px] text-red-700 dark:border-red-900 dark:bg-red-950/30 dark:text-red-300">{error}</div>}

        {loading && <Card title="Screen in Progress"><p className="text-[14px] text-neutral-500">Scanning the curated universe in throttled batches. This may take several minutes.</p></Card>}

        {!loading && result && (
          <div className="flex h-full min-h-0 flex-col">
            <div className="grid shrink-0 gap-3 sm:grid-cols-2 xl:grid-cols-4">
              <Card title="Universe"><p className="text-[22px] font-bold">{result.universe ?? result.scanned}</p></Card>
              <Card title="Candidates"><p className="text-[22px] font-bold">{result.candidates.length}</p></Card>
              <Card title="Failed"><p className="text-[22px] font-bold">{result.failed}</p></Card>
              <Card title="Cache"><StatusBadge status={result.cached ? 'healthy' : 'hold'} label={result.cached ? 'Cached' : 'Fresh'} /></Card>
            </div>

            <Card title="Ranked Results" className="mt-4 min-h-[260px] flex-1 md:min-h-0" bodyClassName="flex flex-col">
              {result.candidates.length ? (
                <div className="h-full min-h-0 overflow-auto rounded-lg border border-neutral-200 dark:border-neutral-700">
                  <table className="w-full min-w-[760px] text-left text-[13px]">
                    <thead className="sticky top-0 z-10 bg-neutral-50 dark:bg-neutral-900">
                      <tr><th className="p-2">Rank</th><th className="p-2">Symbol</th><th className="p-2">Current</th><th className="p-2">Fair Value</th><th className="p-2">Discount</th><th className="p-2">Dividend</th><th className="p-2">Yield</th></tr>
                    </thead>
                    <tbody>{result.candidates.map((candidate, index) => (
                      <tr key={candidate.symbol} className="border-t border-neutral-200 dark:border-neutral-700">
                        <td className="p-2">{index + 1}</td>
                        <td className="p-2"><Link href={`/stock/overview?symbol=${encodeURIComponent(candidate.symbol)}`} className="font-semibold underline underline-offset-2">{candidate.symbol}</Link><p className="max-w-48 truncate text-[12px] text-neutral-500">{candidate.name}</p></td>
                        <td className="p-2">${candidate.currentPrice.toFixed(2)}</td>
                        <td className="p-2">${candidate.estimatedFairValue.toFixed(2)}</td>
                        <td className="p-2 font-semibold text-positive">+{candidate.discountPct.toFixed(1)}%</td>
                        <td className="p-2"><StatusBadge status={candidate.dividendStatus === 'healthy' ? 'healthy' : 'mixed'} label={candidate.dividendStatus} /></td>
                        <td className="p-2">{candidate.dividendYield.toFixed(2)}%</td>
                      </tr>
                    ))}</tbody>
                  </table>
                </div>
              ) : <p className="text-[13px] text-neutral-500">No candidates met the halal, dividend, and valuation filters.</p>}
            </Card>

            <p className="mt-4 shrink-0 text-[12px] text-neutral-500">Screening estimates are not investment advice. Fair-value estimates are model outputs and may change with market data.</p>
          </div>
        )}
      </div>
    </div>
  );
}
