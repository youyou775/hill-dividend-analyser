import { NextRequest, NextResponse } from 'next/server';
import { getStockData } from '@/lib/0.entry/get-stock-data';
import type { StockData } from '@/lib/6.types/types';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const CURATED_UNIVERSE = [
    'AAPL', 'MSFT', 'NVDA', 'GOOGL', 'META', 'AVGO', 'ADBE',
    'AMZN', 'TSLA', 'HD', 'COST', 'MCD', 'SBUX', 'NKE',
    'JNJ', 'PFE', 'MRK', 'ABBV', 'AMGN', 'LLY',
    'PG', 'KO', 'PEP', 'WMT', 'CAT', 'HON', 'UNH',
] as const;

const CACHE_TTL_MS = 15 * 60 * 1000;
const SCAN_DELAY_MS = 250;

export interface ScreenerCandidate {
    symbol: string;
    name: string;
    currentPrice: number;
    estimatedFairValue: number;
    discountPct: number;
    dividendStatus: StockData['dividendStatus'];
    dividendYield: number;
    halalReasons: string[];
}

interface ScreenerCache {
    expiresAt: number;
    candidates: ScreenerCandidate[];
    scanned: number;
    failed: number;
}

let cache: ScreenerCache | null = null;

function sleep(ms: number) {
    return new Promise((resolve) => setTimeout(resolve, ms));
}

async function runBatches<T>(items: readonly T[], batchSize: number, task: (item: T) => Promise<void>) {
    for (let index = 0; index < items.length; index += batchSize) {
        await Promise.all(items.slice(index, index + batchSize).map(task));
        if (index + batchSize < items.length) await sleep(SCAN_DELAY_MS);
    }
}

export async function GET(request: NextRequest) {
    const refresh = request.nextUrl.searchParams.get('refresh') === '1';
    if (!refresh && cache && cache.expiresAt > Date.now()) {
        return NextResponse.json({ ...cache, cached: true });
    }

    const candidates: ScreenerCandidate[] = [];
    let scanned = 0;
    let failed = 0;

    await runBatches(CURATED_UNIVERSE, 4, async (symbol) => {
        scanned++;
        try {
            const { data, isSample } = await getStockData(symbol);
            if (isSample) {
                failed++;
                return;
            }

            if (!data.isHalalCompliant || data.dividendStatus === 'poor') return;

            const currentPrice = data.currentPrice;
            const estimatedFairValue = data.estimatedFairValue;
            if (!Number.isFinite(currentPrice) || !Number.isFinite(estimatedFairValue) || currentPrice <= 0 || estimatedFairValue <= 0) return;

            const discountPct = ((estimatedFairValue - currentPrice) / currentPrice) * 100;
            if (discountPct <= 0) return;

            candidates.push({
                symbol: data.symbol,
                name: data.name,
                currentPrice,
                estimatedFairValue,
                discountPct,
                dividendStatus: data.dividendStatus,
                dividendYield: data.dividendYield,
                halalReasons: data.halalReasons,
            });
        } catch (error) {
            failed++;
            console.warn(`[screener] ${symbol} failed`, error);
        }
    });

    candidates.sort((a, b) => b.discountPct - a.discountPct);
    const topTen = candidates.slice(0, 10);
    cache = {
        expiresAt: Date.now() + CACHE_TTL_MS,
        candidates: topTen,
        scanned,
        failed,
    };

    return NextResponse.json({ ...cache, universe: CURATED_UNIVERSE.length, cached: false });
}
