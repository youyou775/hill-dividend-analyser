'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Moon, Sun, Construction, Menu, X } from 'lucide-react';

/**
 * Single source of truth for the app's navigation structure. Add a page
 * here (built or planned) and it shows up in the sidebar — this is meant to
 * double as the project's visible roadmap, not just a menu. `status:
 * 'planned'` pages render as disabled with a "Coming soon" tag rather than
 * being left out, per the project's "plan pages before building them" goal.
 * See ARCHITECTURE.md for how a planned page becomes a built one.
 */
const NAV_SECTIONS: {
  label: string;
  items: { label: string; href: string; status: 'built' | 'planned' }[];
}[] = [
    {
      label: 'Stock Analysis',
      items: [
        { label: 'Overview', href: '/stock/overview', status: 'built' },
        { label: 'Dividend Growth', href: '/stock/dividend', status: 'built' },
        { label: 'Profitability', href: '/stock/profitability', status: 'built' },
        { label: 'Sensitivity Analysis', href: '/stock/sensitivity', status: 'built' },
        { label: 'Financials & Info', href: '/stock/financials', status: 'built' },
      ],
    },
    {
      label: 'Portfolio Tools',
      items: [
        { label: 'Diversification', href: '/portfolio/diversification', status: 'built' },
        { label: 'Purification', href: '/portfolio/purification', status: 'built' },
        { label: 'Income & Growth', href: '/portfolio/income', status: 'built' },
        { label: 'Top 10 Discounts', href: '/screener', status: 'built' },
        { label: 'Import Portfolio', href: '/portfolio/import', status: 'built' },
      ],
    },
  ];

export default function Sidebar() {
  const pathname = usePathname();
  const [dark, setDark] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    setDark(document.documentElement.classList.contains('dark'));
  }, []);

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  function toggleDark() {
    const next = !dark;
    setDark(next);
    document.documentElement.classList.toggle('dark', next);
    try {
      localStorage.setItem('theme', next ? 'dark' : 'light');
    } catch {
      // localStorage may be unavailable (e.g. private browsing) — theme just won't persist
    }
  }

  return (
    <>
      <button
        type="button"
        aria-label="Open navigation"
        onClick={() => setOpen(true)}
        className="fixed left-3 top-3 z-40 flex h-10 w-10 items-center justify-center rounded-xl border border-[#dde4df] bg-white/95 text-neutral-700 shadow-[0_8px_24px_rgba(18,35,28,0.12)] backdrop-blur md:hidden dark:border-neutral-700 dark:bg-neutral-800/95 dark:text-neutral-100"
      >
        <Menu size={18} />
      </button>

      {open && (
        <button type="button" aria-label="Close navigation" onClick={() => setOpen(false)} className="fixed inset-0 z-40 bg-[#152018]/35 backdrop-blur-[2px] md:hidden" />
      )}

      <aside className={`fixed inset-y-0 left-0 z-50 flex h-dvh w-60 shrink-0 flex-col gap-5 border-r border-[#e1e6e2] bg-[#fbfcfb]/95 p-3 shadow-xl backdrop-blur-xl transition-transform duration-200 md:relative md:z-auto md:h-full md:translate-x-0 md:shadow-none dark:border-neutral-700/80 dark:bg-[#1c1f1d]/95 ${open ? 'translate-x-0' : '-translate-x-full'}`}>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 px-1 text-[16px] font-bold">
            <svg xmlns="http://www.w3.org/2000/svg" width="44" height="49" viewBox="0 0 44 49" fill="none">
              <path d="M43.3288 49H0V0H43.3288V49Z" fill="#171717" />
              <path d="M26.0054 24.0935V30.7361H8.75045V24.1467H3.19752V36.2967H8.75045H26.0054H26.1138H31.5588V24.0935H26.0054Z" fill="#999999" />
              <path d="M31.6845 10.085H26.1315V13.8392H31.6845V10.085Z" fill="#999999" />
              <path d="M40.1331 2.63849H3.25054V8.19916H40.1331V2.63849Z" fill="#E5E5E5" />
              <path d="M3.25068 10.085V17.5935V21.2858H34.5253V39.0513H8.80361V44.6119H40.0782V41.8318V39.0513V18.5053V15.7249H8.80361V10.085H3.25068Z" fill="#E5E5E5" />
            </svg>
            <span>Hill Dividend Analyzer</span>
          </div>
          <button type="button" aria-label="Close navigation" onClick={() => setOpen(false)} className="rounded-lg p-1.5 text-neutral-500 md:hidden"><X size={18} /></button>
        </div>

        <nav className="flex flex-1 flex-col gap-4">
          {NAV_SECTIONS.map((section) => (
            <div key={section.label}>
              <p className="mb-1 px-1 text-[12px] font-semibold uppercase tracking-wide text-neutral-400">{section.label}</p>
              <div className="flex flex-col gap-0.5">
                {section.items.map((item) => {
                  const active = pathname === item.href;
                  if (item.status === 'planned') {
                    return (
                      <div
                        key={item.href}
                        title="Planned — not built yet"
                        className="flex cursor-not-allowed items-center justify-between rounded-lg px-2 py-1.5 text-[14px] text-neutral-400 dark:text-neutral-500"
                      >
                        <span>{item.label}</span>
                        <Construction size={11} className="shrink-0" />
                      </div>
                    );
                  }
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      className={`group flex items-center rounded-xl px-3 py-2 text-[13px] font-medium transition-all ${active
                        ? 'bg-emerald-700 text-white shadow-[0_6px_16px_rgba(4,120,87,0.16)] dark:bg-emerald-500 dark:text-neutral-950'
                        : 'text-neutral-600 hover:bg-[#edf1ee] hover:text-neutral-900 dark:text-neutral-300 dark:hover:bg-neutral-700/70 dark:hover:text-white'
                        }`}
                    >
                      <span className="mr-2 h-1.5 w-1.5 rounded-full bg-transparent group-[.bg-emerald-700]:bg-white" />
                      {item.label}
                    </Link>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>

        <button
          onClick={toggleDark}
          aria-label="Toggle dark mode"
          className="flex shrink-0 items-center gap-2 rounded-lg px-2 py-1.5 text-[14px] text-neutral-500 hover:bg-neutral-100 dark:text-neutral-400 dark:hover:bg-neutral-700"
        >
          {dark ? <Sun size={14} /> : <Moon size={14} />}
          {dark ? 'Light mode' : 'Dark mode'}
        </button>
      </aside>
    </>
  );
}
