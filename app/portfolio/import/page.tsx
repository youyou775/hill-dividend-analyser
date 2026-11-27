'use client';

import { ComingSoon } from '@/components/planned/ComingSoon';
import { useRef, useState, type ChangeEvent, type DragEvent } from 'react';
import { usePortfolioImport } from '@/components/layout/PortfolioImportContext';
import { Card } from '@/components/shared/ui';

function ImportPageInner() {
  const inputRef = useRef<HTMLInputElement>(null);
  const [status, setStatus] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);
  const { portfolio, loading, error, importCsv, clearPortfolio } = usePortfolioImport();

  async function readFile(file: File) {
    setStatus(null);
    if (!/\.csv$/i.test(file.name) && file.type !== 'text/csv') {
      setStatus('Please choose a .csv Schwab positions export.');
      return;
    }

    const text = await file.text();
    const result = importCsv(text);
    setStatus(result.ok ? result.message : result.message);
  }

  async function handleChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (file) await readFile(file);
    event.target.value = '';
  }

  async function handleDrop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    setDragging(false);
    const file = event.dataTransfer.files?.[0];
    if (file) await readFile(file);
  }

  const totalMarketValue = portfolio?.holdings.reduce((total, holding) => total + holding.marketValue, 0) ?? 0;
  const totalCostBasis = portfolio?.holdings.reduce((total, holding) => total + holding.costBasis, 0) ?? 0;

  return (
    <div className="h-full min-w-0 overflow-hidden px-2 pb-2 pt-14 md:p-4">
      <Card title="Import Portfolio" className="h-full max-w-5xl" bodyClassName="overflow-hidden">
        <div className="flex h-full min-h-0 flex-col gap-4">
          <p className="shrink-0 text-[14px] text-neutral-600 dark:text-neutral-300">
            Upload the CSV exported from your Charles Schwab positions page.
          </p>

          <div
            onDragEnter={(event) => { event.preventDefault(); setDragging(true); }}
            onDragOver={(event) => event.preventDefault()}
            onDragLeave={() => setDragging(false)}
            onDrop={handleDrop}
            className={`flex shrink-0 min-h-32 flex-col items-center justify-center rounded-xl border-2 border-dashed p-6 text-center transition-colors ${dragging ? 'border-neutral-700 bg-neutral-100 dark:border-neutral-300 dark:bg-neutral-800' : 'border-neutral-300 dark:border-neutral-700'
              }`}
          >
            <p className="mb-3 text-[14px] font-medium">Drop your Schwab CSV here</p>
            <button
              type="button"
              onClick={() => inputRef.current?.click()}
              className="rounded-lg bg-neutral-800 px-4 py-2 text-[14px] font-medium text-white hover:bg-neutral-700 dark:bg-neutral-100 dark:text-neutral-900"
            >
              Choose CSV file
            </button>
            <input ref={inputRef} type="file" accept=".csv,text/csv" className="hidden" onChange={handleChange} />
          </div>

          {status && (
            <div className={`rounded-lg p-3 text-[13px] ${error ? 'bg-red-50 text-red-700' : 'bg-neutral-100 text-neutral-700 dark:bg-neutral-900/40 dark:text-neutral-300'}`}>
              {status}
            </div>
          )}

          {loading && <p className="text-[13px] text-neutral-500">Loading saved portfolio...</p>}

          {portfolio && (
            <>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <div className="rounded-lg border border-neutral-200 p-3 dark:border-neutral-700">
                  <p className="text-[12px] text-neutral-500">Holdings</p>
                  <p className="text-[18px] font-semibold">{portfolio.holdings.length}</p>
                </div>
                <div className="rounded-lg border border-neutral-200 p-3 dark:border-neutral-700">
                  <p className="text-[12px] text-neutral-500">Market Value</p>
                  <p className="text-[18px] font-semibold">${totalMarketValue.toLocaleString(undefined, { maximumFractionDigits: 2 })}</p>
                </div>
                <div className="rounded-lg border border-neutral-200 p-3 dark:border-neutral-700">
                  <p className="text-[12px] text-neutral-500">Cost Basis</p>
                  <p className="text-[18px] font-semibold">${totalCostBasis.toLocaleString(undefined, { maximumFractionDigits: 2 })}</p>
                </div>
                <div className="rounded-lg border border-neutral-200 p-3 dark:border-neutral-700">
                  <p className="text-[12px] text-neutral-500">Source</p>
                  <p className="text-[18px] font-semibold">Schwab</p>
                </div>
              </div>

              <div className="flex justify-end">
                <button type="button" onClick={() => { clearPortfolio(); setStatus('Portfolio cleared.'); }} className="rounded-lg border border-neutral-300 px-3 py-2 text-[13px] hover:bg-neutral-100 dark:border-neutral-700">
                  Clear portfolio
                </button>
              </div>

              <div className="min-h-0 flex-1 overflow-auto rounded-lg border border-neutral-200 dark:border-neutral-700">
                <table className="w-full text-left text-[13px]">
                  <thead className="sticky top-0 z-10 bg-neutral-50 dark:bg-neutral-900/40">
                    <tr>
                      <th className="p-2">Symbol</th>
                      <th className="p-2">Description</th>
                      <th className="p-2">Shares</th>
                      <th className="p-2">Price</th>
                      <th className="p-2">Cost Basis</th>
                      <th className="p-2">Market Value</th>
                    </tr>
                  </thead>
                  <tbody>
                    {portfolio.holdings.map((holding) => (
                      <tr key={`${holding.account}-${holding.symbol}`} className="border-t border-neutral-200 dark:border-neutral-700">
                        <td className="p-2 font-semibold">{holding.symbol}</td>
                        <td className="p-2">{holding.description}</td>
                        <td className="p-2">{holding.shares.toLocaleString()}</td>
                        <td className="p-2">${holding.price.toLocaleString(undefined, { maximumFractionDigits: 2 })}</td>
                        <td className="p-2">${holding.costBasis.toLocaleString(undefined, { maximumFractionDigits: 2 })}</td>
                        <td className="p-2">${holding.marketValue.toLocaleString(undefined, { maximumFractionDigits: 2 })}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </div>
      </Card>
    </div>
  );
}

export default function ImportPage() {
  return <ImportPageInner />;
}
