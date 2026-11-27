'use client';

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { parseSchwabCsv, type ImportedPortfolio, type PortfolioHolding } from '@/lib/portfolio/schwab-import';

const STORAGE_KEY = 'halal-analyzer:portfolio';

interface PortfolioImportContextValue {
    portfolio: ImportedPortfolio | null;
    loading: boolean;
    error: string | null;
    importCsv: (text: string) => { ok: boolean; message: string; holdings: PortfolioHolding[] };
    clearPortfolio: () => void;
}

const PortfolioImportContext = createContext<PortfolioImportContextValue | null>(null);

export function PortfolioImportProvider({ children }: { children: ReactNode }) {
    const [portfolio, setPortfolio] = useState<ImportedPortfolio | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        try {
            const saved = localStorage.getItem(STORAGE_KEY);
            if (saved) {
                const parsed = JSON.parse(saved) as ImportedPortfolio;
                if (parsed?.source === 'schwab' && Array.isArray(parsed.holdings)) setPortfolio(parsed);
            }
        } catch {
            setError('The saved portfolio could not be loaded.');
        } finally {
            setLoading(false);
        }
    }, []);

    const clearPortfolio = useCallback(() => {
        localStorage.removeItem(STORAGE_KEY);
        setPortfolio(null);
        setError(null);
    }, []);

    const importCsv = useCallback((text: string) => {
        const parsed = parseSchwabCsv(text);
        if (parsed.holdings.length === 0) {
            const message = 'This file could not be read as a Schwab positions export. Please upload the full CSV, not a screenshot or filtered export.';
            setError(message);
            return { ok: false, message, holdings: [] };
        }

        const next: ImportedPortfolio = {
            source: 'schwab',
            importedAt: new Date().toISOString(),
            holdings: parsed.holdings,
        };

        try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
        } catch {
            setError('The portfolio was imported but could not be saved in this browser.');
        }

        setPortfolio(next);
        setError(null);
        return { ok: true, message: `Imported ${parsed.holdings.length} holdings.`, holdings: parsed.holdings };
    }, []);

    const value = useMemo(() => ({ portfolio, loading, error, importCsv, clearPortfolio }), [portfolio, loading, error, importCsv, clearPortfolio]);

    return <PortfolioImportContext.Provider value={value}>{children}</PortfolioImportContext.Provider>;
}

export function usePortfolioImport(): PortfolioImportContextValue {
    const context = useContext(PortfolioImportContext);
    if (!context) throw new Error('usePortfolioImport must be used inside PortfolioImportProvider');
    return context;
}
