import { Card, Delta } from '../../shared/ui';
import type { StockData } from '@/lib/6.types/types';

export default function MetricGrid({ data }: { data: StockData }) {
  const items = [
    { label: 'Price', value: `$${data.currentPrice.toFixed(2)}`, delta: data.priceChangePct52w, hint: '52wk' },
    { label: 'Div Yield', value: `${data.dividendYield.toFixed(2)}%`, delta: data.dividendYieldChangeYoY, hint: 'vs prev yr' },
    { label: 'TTM PE', value: data.ttmPE.toFixed(0), delta: data.peVsAvg, hint: 'vs avg' },
    { label: 'Div Streak', value: `${data.dividendGrowthStreak}yrs`, delta: 0, hint: '' },
  ];

  return (
    <div className="grid h-full grid-cols-2 gap-2">
      {items.map((item, index) => (
        <Card key={item.label} className="!p-3 transition-transform duration-200 hover:-translate-y-0.5">
          <div className="flex items-center justify-between">
            <p className="text-[11px] font-medium uppercase tracking-[0.08em] text-neutral-400">{item.label}</p>
            <span className={`h-1.5 w-1.5 rounded-full ${index === 0 ? 'bg-emerald-500' : 'bg-[#d7ddd8]'}`} />
          </div>
          <p className="mt-2 text-[21px] font-bold leading-none tracking-[-0.04em] text-neutral-900 dark:text-neutral-100">{item.value}</p>
          {item.hint && (
            <div className="mt-2 flex items-center gap-1">
              <Delta value={item.delta} />
              <span className="text-[10px] text-neutral-400">{item.hint}</span>
            </div>
          )}
        </Card>
      ))}
    </div>
  );
}
