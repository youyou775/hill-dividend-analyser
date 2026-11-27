'use client';

import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { usePortfolioImport } from '@/components/layout/PortfolioImportContext';
import type { StockData } from '@/lib/6.types/types';

export interface HoldingAnalysis {
    symbol: string;
    shares: number;
    marketValue: number;
    data: StockData | null;
    error?: string;
}

interface PortfolioAnalysisValue {
    analyses: HoldingAnalysis[];
    loaded: number;
    analyzing: boolean;
}

const PortfolioAnalysisContext = createContext<PortfolioAnalysisValue | null>(null);

async function runWithConcurrency<T>(items: T[], concurrency: number, task: (item: T) => Promise<void>) {
    let index = 0;
    async function worker() {
        while (index < items.length) {
            const current = index++;
            await task(items[current]);
            await new Promise((resolve) => setTimeout(resolve, 120));
        }
    }
    await Promise.all(Array.from({ length: Math.min(concurrency, items.length) }, () => worker()));
}

export function PortfolioAnalysisProvider({ children }: { children: ReactNode }) {
    const { portfolio } = usePortfolioImport();
    const [analyses, setAnalyses] = useState<HoldingAnalysis[]>([]);
    const [loaded, setLoaded] = useState(0);
    const [analyzing, setAnalyzing] = useState(false);

    useEffect(() => {
        if (!portfolio?.holdings.length) {
            setAnalyses([]);
            setLoaded(0);
            setAnalyzing(false);
            return;
        }

        let cancelled = false;
        const unique = new Map<string, HoldingAnalysis>();
        for (const holding of portfolio.holdings) {
            const current = unique.get(holding.symbol);
            if (current) {
                unique.set(holding.symbol, { ...current, shares: current.shares + holding.shares, marketValue: current.marketValue + holding.marketValue });
            } else {
                unique.set(holding.symbol, { symbol: holding.symbol, shares: holding.shares, marketValue: holding.marketValue, data: null });
            }
        }

        const initial = [...unique.values()].sort((a, b) => b.marketValue - a.marketValue);
        setAnalyses(initial);
        setLoaded(0);
        setAnalyzing(true);

        void runWithConcurrency(initial, 3, async (item) => {
            try {
                const response = await fetch(`/api/stock/${encodeURIComponent(item.symbol)}`);
                const json = await response.json();
                if (!response.ok) throw new Error(json.error || 'Could not load stock data');
                if (!cancelled) setAnalyses((current) => current.map((entry) => entry.symbol === item.symbol ? { ...entry, data: json.data as StockData } : entry));
            } catch (error) {
                if (!cancelled) setAnalyses((current) => current.map((entry) => entry.symbol === item.symbol ? { ...entry, error: error instanceof Error ? error.message : 'Could not load stock data' } : entry));
            } finally {
                if (!cancelled) setLoaded((count) => count + 1);
            }
        }).finally(() => {
            if (!cancelled) setAnalyzing(false);
        });

        return () => { cancelled = true; };
    }, [portfolio]);

    const value = useMemo(() => ({ analyses, loaded, analyzing }), [analyses, loaded, analyzing]);
    return <PortfolioAnalysisContext.Provider value={value}>{children}</PortfolioAnalysisContext.Provider>;
}

export function usePortfolioAnalysis() {
    const context = useContext(PortfolioAnalysisContext);
    if (!context) throw new Error('usePortfolioAnalysis must be used inside PortfolioAnalysisProvider');
    return context;
}
