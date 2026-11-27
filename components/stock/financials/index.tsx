import SentimentCard from './SentimentCard';
import CompanyInfo from './CompanyInfo';
import FinancialStatements from './FinancialStatements';
import type { StockData } from '@/lib/6.types/types';

export default function FinancialsTab({ data }: { data: StockData }) {
  return (
    <div className="grid h-auto grid-cols-1 gap-2 md:gap-3 lg:h-full lg:grid-cols-12">
      <div className="flex min-h-0 flex-col gap-2 md:gap-3 lg:col-span-3">
        <div className="h-[280px] shrink-0 lg:h-auto lg:min-h-0 lg:flex-1">
          <SentimentCard data={data} />
        </div>
        <div className="h-[280px] shrink-0 lg:h-auto lg:min-h-0 lg:flex-1">
          <CompanyInfo data={data} />
        </div>
      </div>
      <div className="h-[520px] min-h-0 shrink-0 lg:h-full lg:col-span-9">
        <FinancialStatements data={data} />
      </div>
    </div>
  );
}
