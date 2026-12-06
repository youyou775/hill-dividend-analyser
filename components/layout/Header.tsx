'use client';

import { useState } from 'react';
import { Search } from 'lucide-react';

export default function Header({ symbol, onSearch }: { symbol: string; onSearch: (s: string) => void }) {
  const [query, setQuery] = useState('');

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (query.trim()) {
      onSearch(query.trim().toUpperCase());
      setQuery('');
    }
  }

  return (
    <header className="flex shrink-0 items-center justify-between gap-3 rounded-[18px] border border-[#e2e6e2] bg-white/90 px-3 pl-14 py-2.5 shadow-[0_8px_24px_rgba(18,35,28,0.045)] backdrop-blur md:px-4 md:pl-4 dark:border-neutral-700/80 dark:bg-neutral-800/90">
      <form onSubmit={handleSubmit} className="flex w-full max-w-md flex-1 items-center gap-2">
        <div className="flex w-full items-center gap-2 rounded-xl border border-transparent bg-[#f1f3f1] px-3 py-2 transition focus-within:border-emerald-300 focus-within:bg-white focus-within:ring-4 focus-within:ring-emerald-100/60 dark:bg-neutral-700/80 dark:focus-within:border-emerald-700 dark:focus-within:bg-neutral-800 dark:focus-within:ring-emerald-950/40">
          <Search size={15} className="shrink-0 text-neutral-400" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search ticker"
            aria-label="Search stock ticker"
            className="w-full bg-transparent text-[13px] outline-none placeholder:text-neutral-400"
          />
        </div>
      </form>
      <div className="flex shrink-0 items-center gap-2">
        <span className="hidden text-[11px] font-medium uppercase tracking-[0.12em] text-neutral-400 sm:block">Equity</span>
        <span className="rounded-lg bg-[#edf5f1] px-2.5 py-1.5 text-[14px] font-bold tracking-[0.04em] text-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300">{symbol}</span>
      </div>
    </header>
  );
}
