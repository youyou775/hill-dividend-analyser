'use client';

import { useState, useMemo } from 'react';
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts';
import { Card } from '../../shared/ui';
import type { StockData } from '@/lib/6.types/types';

const RANGES = ['YTD', '1Y', '5Y', '10Y', 'All'] as const;
type Range = (typeof RANGES)[number];

export default function PriceChart({ data }: { data: StockData }) {
  const [range, setRange] = useState<Range>('5Y');

  const filtered = useMemo(() => {
    const hist = data.priceHistory;
    if (range === 'All' || hist.length === 0) return hist;
    const now = new Date(hist[hist.length - 1].date);
    const cutoff = new Date(now);
    if (range === 'YTD') cutoff.setMonth(0, 1);
    if (range === '1Y') cutoff.setFullYear(now.getFullYear() - 1);
    if (range === '5Y') cutoff.setFullYear(now.getFullYear() - 5);
    if (range === '10Y') cutoff.setFullYear(now.getFullYear() - 10);
    return hist.filter((p) => new Date(p.date) >= cutoff);
  }, [data.priceHistory, range]);

  return (
    <Card title="Price chart" bodyClassName="flex flex-col">
      <div className="mb-2 flex shrink-0 justify-end gap-1 rounded-lg bg-[#f4f6f4] p-1 dark:bg-neutral-900/50">
        {RANGES.map((r) => (
          <button
            key={r}
            onClick={() => setRange(r)}
            className={`rounded-md px-2.5 py-1 text-[11px] font-medium transition ${
              range === r
                ? 'bg-white text-emerald-800 shadow-sm dark:bg-neutral-700 dark:text-emerald-300'
                : 'text-neutral-400 hover:text-neutral-700 dark:hover:text-neutral-200'
            }`}
          >
            {r}
          </button>
        ))}
      </div>
      <div className="min-h-0 flex-1">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={filtered} margin={{ top: 4, right: 8, left: -20, bottom: 0 }}>
            <XAxis dataKey="date" tick={{ fontSize: 10, fill: '#8a918c' }} axisLine={false} tickLine={false} minTickGap={40} />
            <YAxis domain={['auto', 'auto']} tick={{ fontSize: 10, fill: '#8a918c' }} axisLine={false} tickLine={false} />
            <Tooltip contentStyle={{ borderRadius: 12, border: '1px solid #e2e6e2', boxShadow: '0 8px 24px rgba(18,35,28,.10)', fontSize: 12 }} formatter={(v: number) => [`$${v.toFixed(2)}`, 'Price']} />
            <Line type="monotone" dataKey="close" stroke="#087f5b" dot={false} activeDot={{ r: 4, fill: '#087f5b', strokeWidth: 3, stroke: '#dff1e8' }} strokeWidth={2} />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </Card>
  );
}
