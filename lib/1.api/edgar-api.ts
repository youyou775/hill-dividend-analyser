import YahooFinance from 'yahoo-finance2';
import type { RawYahooData, RawStatements } from './yahoo-api';

const yahooFinance = new YahooFinance({ suppressNotices: ['yahooSurvey'] });
const SEC_HOST = 'https://data.sec.gov';
const SEC_INDEX_HOST = 'https://www.sec.gov';
const SEC_USER_AGENT = process.env.SEC_USER_AGENT || 'HalalDividendAnalyzer dev@example.com';

interface SecFactEntry {
    start?: string;
    end: string;
    val: number;
    accn: string;
    fy?: number;
    fp?: string;
    form: string;
    filed: string;
    frame?: string;
}

interface SecFact {
    units: Record<string, SecFactEntry[]>;
}

interface SecCompanyFacts {
    cik: number;
    entityName: string;
    facts: Record<string, Record<string, SecFact>>;
}

interface TickerEntry {
    cik_str: number;
    ticker: string;
    title: string;
}

const tickerCache = new Map<string, TickerEntry>();
let tickerIndexPromise: Promise<TickerEntry[] | null> | null = null;
const factsCache = new Map<string, Promise<SecCompanyFacts | null>>();
const rawCache = new Map<string, Promise<RawYahooData>>();

function sleep(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
}

async function secFetch<T>(url: string, retries = 2): Promise<T | null> {
    for (let attempt = 0; attempt <= retries; attempt++) {
        try {
            const response = await fetch(url, {
                cache: 'no-store',
                headers: {
                    Accept: 'application/json',
                    'User-Agent': SEC_USER_AGENT,
                },
            });

            if (response.status === 429 || response.status >= 500) {
                if (attempt < retries) {
                    await sleep(750 * (attempt + 1));
                    continue;
                }
            }

            if (!response.ok) {
                console.warn(`[edgar-api] ${url} -> ${response.status}`);
                return null;
            }

            return (await response.json()) as T;
        } catch (error) {
            console.warn(`[edgar-api] request failed: ${url}`, error);
            if (attempt < retries) await sleep(750 * (attempt + 1));
        }
    }
    return null;
}

async function getTickerIndex(): Promise<TickerEntry[] | null> {
    if (tickerIndexPromise) return tickerIndexPromise;

    tickerIndexPromise = (async () => {
        const data = await secFetch<Record<string, TickerEntry>>(
            `${SEC_INDEX_HOST}/files/company_tickers.json`
        );
        if (!data) return null;
        return Object.values(data);
    })();

    return tickerIndexPromise;
}

async function resolveCik(symbol: string): Promise<{ cik: string; name: string } | null> {
    const normalized = symbol.trim().toUpperCase();
    const cached = tickerCache.get(normalized);
    if (cached) {
        return {
            cik: String(cached.cik_str).padStart(10, '0'),
            name: cached.title,
        };
    }

    const index = await getTickerIndex();
    const entry = index?.find((item) => item.ticker?.toUpperCase() === normalized);
    if (!entry) return null;

    tickerCache.set(normalized, entry);
    return {
        cik: String(entry.cik_str).padStart(10, '0'),
        name: entry.title,
    };
}

function getCompanyFacts(cik: string): Promise<SecCompanyFacts | null> {
    if (!factsCache.has(cik)) {
        factsCache.set(
            cik,
            secFetch<SecCompanyFacts>(`${SEC_HOST}/api/xbrl/companyfacts/CIK${cik}.json`)
        );
    }
    return factsCache.get(cik)!;
}

function isAnnualForm(entry: SecFactEntry): boolean {
    return entry.form === '10-K' || entry.form === '10-K/A';
}

function isUsdEntry(entry: SecFactEntry): boolean {
    return typeof entry.val === 'number' && Number.isFinite(entry.val);
}

function factEntries(fact: SecFact | undefined, units: string[] = ['USD']): SecFactEntry[] {
    if (!fact?.units) return [];

    for (const unit of units) {
        const entries = fact.units[unit];
        if (entries?.length) {
            return entries.filter(isUsdEntry).filter(isAnnualForm);
        }
    }

    return [];
}

function getAnnualFactMap(
    facts: SecCompanyFacts,
    conceptNames: string[],
    taxonomy = 'us-gaap',
    units: string[] = ['USD']
): Map<number, { date: Date; value: number }> {
    let richest: Map<number, { date: Date; value: number }> | null = null;

    for (const conceptName of conceptNames) {
        const fact = facts.facts?.[taxonomy]?.[conceptName];
        const entries = factEntries(fact, units);

        if (!entries.length) continue;

        const byYear = new Map<number, { date: Date; value: number; filed: string; amended: boolean }>();

        for (const entry of entries) {
            const end = new Date(`${entry.end}T00:00:00Z`);
            if (Number.isNaN(end.getTime())) continue;

            const year = end.getUTCFullYear();
            const amended = entry.form === '10-K/A';
            const existing = byYear.get(year);
            const candidateRank = `${entry.filed}-${entry.accn}`;
            const existingRank = existing ? `${existing.filed}-${existing.amended ? 'amended' : 'original'}` : '';

            if (!existing || candidateRank > existingRank || (!amended && existing.amended)) {
                byYear.set(year, { date: end, value: entry.val, filed: entry.filed, amended });
            }
        }

        if (byYear.size) {
            const normalized = new Map([...byYear].map(([year, item]) => [year, { date: item.date, value: item.value }]));
            if (!richest || normalized.size > richest.size) richest = normalized;
        }
    }

    return richest ?? new Map();
}

function getPreferredAnnualFactMap(
    facts: SecCompanyFacts,
    conceptNames: string[],
    minimumYears = 5
): Map<number, { date: Date; value: number }> {
    for (const conceptName of conceptNames) {
        const candidate = getAnnualFactMap(facts, [conceptName]);
        if (candidate.size >= minimumYears) return candidate;
    }
    return new Map();
}

function sumAnnualFacts(
    facts: SecCompanyFacts,
    conceptGroups: string[][]
): Map<number, { date: Date; value: number }> {
    const result = new Map<number, { date: Date; value: number }>();

    for (const concepts of conceptGroups) {
        const values = getAnnualFactMap(facts, concepts);
        for (const [year, item] of values) {
            if (!result.has(year)) result.set(year, item);
        }
    }

    return result;
}

function statementRow(
    facts: SecCompanyFacts,
    year: number,
    date: Date,
    fields: Record<string, Map<number, { date: Date; value: number }>>
): Record<string, unknown> {
    const row: Record<string, unknown> = { date };
    for (const [fieldName, values] of Object.entries(fields)) {
        const item = values.get(year);
        if (item) row[fieldName] = item.value;
    }
    return row;
}

function buildAnnualStatements(facts: SecCompanyFacts): RawStatements {
    const revenue = getMergedAnnualFactMap(facts, ['RevenueFromContractWithCustomerExcludingAssessedTax', 'RevenueFromContractWithCustomersExcludingAssessedTax', 'SalesRevenueGoodsNet', 'Revenues', 'SalesRevenueNet', 'RentalIncomeNet', 'RentalRevenue', 'RevenueNet', 'Revenue']);
    const costOfRevenue = getAnnualFactMap(facts, ['CostOfRevenue', 'CostOfGoodsAndServicesSold', 'CostOfGoodsSold', 'CostOfSales']);
    const reportedGrossProfit = getAnnualFactMap(facts, ['GrossProfit']);
    const grossProfit = new Map<number, { date: Date; value: number }>();
    for (const [year, revenueItem] of revenue) {
        const reported = reportedGrossProfit.get(year);
        const cost = costOfRevenue.get(year);

        if (reported) {
            grossProfit.set(year, reported);
        } else if (cost && revenueItem.value >= 0 && cost.value >= 0) {
            const synthesized = revenueItem.value - cost.value;
            if (synthesized >= 0) {
                grossProfit.set(year, { date: cost.date > revenueItem.date ? cost.date : revenueItem.date, value: synthesized });
            }
        }
    }

    const operatingIncome = getAnnualFactMap(facts, ['OperatingIncomeLoss']);
    const netIncome = getAnnualFactMap(facts, ['NetIncomeLoss']);
    const eps = getAnnualFactMap(facts, ['EarningsPerShareDiluted', 'EarningsPerShareDilutedFromContinuingOperations'], 'us-gaap', ['USD/shares', 'USD-per-shares', 'pure']);
    const dilutedShares = getAnnualFactMap(facts, ['WeightedAverageNumberOfDilutedSharesOutstanding', 'WeightedAverageNumberDilutedSharesOutstanding'], 'us-gaap', ['shares']);

    for (const [year, income] of netIncome) {
        if (eps.has(year)) continue;
        const shares = dilutedShares.get(year);
        if (shares && shares.value > 0) {
            eps.set(year, { date: income.date > shares.date ? income.date : shares.date, value: income.value / shares.value });
        }
    }

    const ebitda = getAnnualFactMap(facts, ['EarningsBeforeInterestTaxesDepreciationDepletionAndAmortization']);

    const totalAssets = getAnnualFactMap(facts, ['Assets']);
    const totalLiabilities = getAnnualFactMap(facts, ['Liabilities']);
    const stockholdersEquity = getAnnualFactMap(facts, ['StockholdersEquity', 'StockholdersEquityIncludingPortionAttributableToNoncontrollingInterest']);
    const cash = getAnnualFactMap(facts, ['CashAndCashEquivalentsAtCarryingValue', 'Cash']);

    const currentDebt = getAnnualFactMap(facts, ['LongTermDebtCurrent', 'ShortTermBorrowings', 'CommercialPaper', 'LoansPayableCurrent']);
    const longDebt = getAnnualFactMap(facts, ['LongTermDebtNoncurrent', 'LongTermDebtAndFinanceLeaseObligations', 'LongTermDebt']);
    const totalDebt = new Map<number, { date: Date; value: number }>();
    for (const year of new Set([...currentDebt.keys(), ...longDebt.keys()])) {
        const current = currentDebt.get(year);
        const long = longDebt.get(year);
        const date = long?.date ?? current?.date;
        if (date) totalDebt.set(year, { date, value: (current?.value ?? 0) + (long?.value ?? 0) });
    }

    const operatingCashFlow = getAnnualFactMap(facts, ['NetCashProvidedByUsedInOperatingActivities']);
    const capitalExpenditure = getAnnualFactMap(facts, ['PaymentsToAcquirePropertyPlantAndEquipment', 'PaymentsToAcquireProductiveAssets', 'PurchasesOfPropertyPlantAndEquipment', 'PaymentsForPropertyPlantAndEquipment', 'PaymentsToAcquireRealEstateAndEquipment', 'AcquisitionOfRealEstateAndEquipment', 'PaymentsToAcquireRealEstate', 'AcquisitionsOfRealEstate', 'AcquisitionOfRealEstate', 'PaymentsToAcquireRealEstateNetOfLiabilitiesAssumed', 'PaymentsForAcquisitionOfRealEstate']);
    const dividends = getAnnualFactMap(facts, ['PaymentsOfDividends', 'DividendsPaid', 'PaymentOfDividends']);
    const buybacks = getAnnualFactMap(facts, ['PaymentsForRepurchaseOfCommonStock', 'RepurchasesOfCommonStock']);

    const allYears = new Set<number>();
    const fieldMaps = [revenue, grossProfit, operatingIncome, netIncome, eps, ebitda, totalAssets, totalLiabilities, stockholdersEquity, cash, totalDebt, operatingCashFlow, capitalExpenditure, dividends, buybacks];
    for (const fieldMap of fieldMaps) for (const year of fieldMap.keys()) allYears.add(year);

    const latestPerYear = new Map<number, Date>();
    for (const fieldMap of fieldMaps) {
        for (const [year, item] of fieldMap) {
            const existing = latestPerYear.get(year);
            if (!existing || item.date > existing) latestPerYear.set(year, item.date);
        }
    }

    const years = [...allYears].sort((a, b) => a - b).filter((year) => year < new Date().getUTCFullYear()).slice(-10);

    const financialRows: any[] = [];
    const balanceRows: any[] = [];
    const cashFlowRows: any[] = [];

    for (const year of years) {
        const periodEnd = latestPerYear.get(year);
        const date = periodEnd
            ? new Date(Date.UTC(year, periodEnd.getUTCMonth(), periodEnd.getUTCDate()))
            : new Date(Date.UTC(year, 11, 31));

        const revenueValue = revenue.get(year)?.value;
        const grossValue = grossProfit.get(year)?.value;
        const operatingValue = operatingIncome.get(year)?.value;
        const netValue = netIncome.get(year)?.value;

        financialRows.push({
            date,
            ...(revenueValue !== undefined ? { totalRevenue: revenueValue } : {}),
            ...(grossValue !== undefined ? { grossProfit: grossValue } : {}),
            ...(operatingValue !== undefined ? { operatingIncome: operatingValue } : {}),
            ...(netValue !== undefined ? { netIncome: netValue } : {}),
            ...(ebitda.get(year) ? { EBITDA: ebitda.get(year)!.value } : {}),
            ...(eps.get(year) ? { dilutedEPS: eps.get(year)!.value } : {}),
        });

        balanceRows.push({
            date,
            ...(totalAssets.get(year) ? { totalAssets: totalAssets.get(year)!.value } : {}),
            ...(totalLiabilities.get(year) ? { totalLiabilitiesNetMinorityInterest: totalLiabilities.get(year)!.value } : {}),
            ...(totalDebt.get(year) ? { totalDebt: totalDebt.get(year)!.value } : {}),
            ...(stockholdersEquity.get(year) ? { stockholdersEquity: stockholdersEquity.get(year)!.value } : {}),
            ...(cash.get(year) ? { cashAndCashEquivalents: cash.get(year)!.value } : {}),
        });

        const capex = capitalExpenditure.get(year)?.value;
        const ocf = operatingCashFlow.get(year)?.value;
        cashFlowRows.push({
            date,
            ...(ocf !== undefined ? { operatingCashFlow: ocf } : {}),
            ...(capex !== undefined ? { capitalExpenditure: -Math.abs(capex) } : {}),
            ...(ocf !== undefined && capex !== undefined ? { freeCashFlow: ocf - Math.abs(capex) } : {}),
            ...(dividends.get(year) ? { commonStockDividendPaid: -Math.abs(dividends.get(year)!.value) } : {}),
            ...(buybacks.get(year) ? { repurchaseOfCapitalStock: -Math.abs(buybacks.get(year)!.value) } : {}),
        });
    }

    return {
        financials: financialRows,
        balanceSheet: balanceRows,
        cashFlow: cashFlowRows,
    };
}

function normalizeYahooQuotes(chart: any): any {
    return chart ?? { quotes: [], events: { dividends: {} } };
}

export async function fetchRawStockData(symbol: string): Promise<RawYahooData> {
    const normalized = symbol.trim().toUpperCase();
    if (rawCache.has(normalized)) return rawCache.get(normalized)!;

    const promise = (async () => {
        const now = new Date();
        const elevenYearsAgo = new Date(now);
        elevenYearsAgo.setFullYear(now.getFullYear() - 11);

        const [summary, chart, news, cikInfo, yfAnnualFin, yfAnnualBal, yfAnnualCash, yfQuarterlyFin, yfQuarterlyBal, yfQuarterlyCash] = await Promise.all([
            yahooFinance.quoteSummary(normalized, {
                modules: ['assetProfile', 'summaryDetail', 'defaultKeyStatistics', 'financialData', 'price', 'recommendationTrend'] as any,
            }) as any,
            yahooFinance.chart(normalized, { period1: elevenYearsAgo, period2: now, interval: '1mo', events: 'div' } as any) as any,
            yahooFinance.search(normalized, { newsCount: 2, quotesCount: 0 }).catch(() => ({ news: [] })) as any,
            resolveCik(normalized),
            yahooFinance.fundamentalsTimeSeries(normalized, { period1: elevenYearsAgo.toISOString().slice(0, 10), period2: now.toISOString().slice(0, 10), type: 'annual', module: 'financials' }).catch(() => []),
            yahooFinance.fundamentalsTimeSeries(normalized, { period1: elevenYearsAgo.toISOString().slice(0, 10), period2: now.toISOString().slice(0, 10), type: 'annual', module: 'balance-sheet' }).catch(() => []),
            yahooFinance.fundamentalsTimeSeries(normalized, { period1: elevenYearsAgo.toISOString().slice(0, 10), period2: now.toISOString().slice(0, 10), type: 'annual', module: 'cash-flow' }).catch(() => []),
            yahooFinance.fundamentalsTimeSeries(normalized, { period1: elevenYearsAgo.toISOString().slice(0, 10), period2: now.toISOString().slice(0, 10), type: 'quarterly', module: 'financials' }).catch(() => []),
            yahooFinance.fundamentalsTimeSeries(normalized, { period1: elevenYearsAgo.toISOString().slice(0, 10), period2: now.toISOString().slice(0, 10), type: 'quarterly', module: 'balance-sheet' }).catch(() => []),
            yahooFinance.fundamentalsTimeSeries(normalized, { period1: elevenYearsAgo.toISOString().slice(0, 10), period2: now.toISOString().slice(0, 10), type: 'quarterly', module: 'cash-flow' }).catch(() => []),
        ]);

        if (!summary?.price) throw new Error(`No market data found for "${normalized}"`);

        let annual: RawStatements = {
            financials: yfAnnualFin as any,
            balanceSheet: yfAnnualBal as any,
            cashFlow: yfAnnualCash as any,
        };

        if (cikInfo) {
            const companyFacts = await getCompanyFacts(cikInfo.cik);
            if (companyFacts) {
                const edgarAnnual = buildAnnualStatements(companyFacts);
                annual = {
                    financials: mergeStatementRows(edgarAnnual.financials, annual.financials),
                    balanceSheet: mergeStatementRows(edgarAnnual.balanceSheet, annual.balanceSheet),
                    cashFlow: mergeStatementRows(edgarAnnual.cashFlow, annual.cashFlow),
                };
            }
        }

        return {
            symbol: normalized,
            summary,
            chart: normalizeYahooQuotes(chart),
            annual,
            quarterly: {
                financials: yfQuarterlyFin as any,
                balanceSheet: yfQuarterlyBal as any,
                cashFlow: yfQuarterlyCash as any,
            },
            news,
        };
    })();

    rawCache.set(normalized, promise);
    return promise;
}

function mergeStatementRows(primary: any[], fallback: any[]): any[] {
    const byYear = new Map<number, any>();

    for (const row of fallback) {
        const date = row?.date instanceof Date ? row.date : new Date(row?.date);
        if (Number.isNaN(date.getTime())) continue;
        byYear.set(date.getUTCFullYear(), { ...row, date });
    }

    for (const row of primary) {
        const date = row?.date instanceof Date ? row.date : new Date(row?.date);
        if (Number.isNaN(date.getTime())) continue;
        const year = date.getUTCFullYear();
        const existing = byYear.get(year) ?? { date };

        for (const [key, value] of Object.entries(row)) {
            if (typeof value === 'number' && Number.isFinite(value)) existing[key] = value;
        }

        existing.date = date;
        byYear.set(year, existing);
    }

    return [...byYear.entries()].sort((a, b) => a[0] - b[0]).map(([, row]) => row);
}

function getMergedAnnualFactMap(
    facts: SecCompanyFacts,
    conceptNames: string[],
    minimumYears = 5
): Map<number, { date: Date; value: number }> {
    const merged = new Map<number, { date: Date; value: number }>();

    for (const conceptName of conceptNames) {
        const candidate = getAnnualFactMap(facts, [conceptName]);
        if (candidate.size >= minimumYears) return candidate;
    }

    return merged;
}
