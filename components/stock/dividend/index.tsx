import DividendCard from './DividendCard';
import DividendGrowthSection from './DividendGrowthSection';
import { Card } from '../../shared/ui';
import type { StockData } from '@/lib/6.types/types';

export default function DividendTab({ data }: { data: StockData }) {
  return (
    <div className="grid h-auto grid-cols-1 gap-2 md:gap-3 lg:h-full lg:grid-cols-12">
      <div className="flex h-auto flex-col gap-2 md:gap-3 lg:min-h-0 lg:col-span-3">
        <div className="h-[250px] shrink-0 lg:h-auto lg:min-h-0 lg:flex-1">
          <DividendCard data={data} />
        </div>
        <div className="h-[220px] shrink-0 lg:h-auto lg:min-h-0 lg:flex-1">
          <Card title="Screening detail" bodyClassName="overflow-y-auto">
            {data.dividendReasons.length === 0 ? (
              <p className="text-[13px] text-neutral-500">Meets every dividend screening criterion, including the preferred ones.</p>
            ) : (
              <ul className="space-y-1.5 text-[13px] text-neutral-600 dark:text-neutral-300">
                {data.dividendReasons.map((r, i) => (
                  <li key={i} className="flex gap-1.5">
                    <span className="text-neutral-400">•</span>
                    <span>{r}</span>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>
      </div>
      <div className="h-[805px] min-h-0 shrink-0 lg:h-full lg:col-span-9">
        <DividendGrowthSection data={data} />
      </div>
    </div>
  );
}
