import type { RawYahooData } from '../1.api/yahoo-api';

const FMP_API_KEY = process.env.FMP_API_KEY || 'YUnNG9ghhqs8qsnhsM4BnObmsc0PicEB';
const FMP_BASE = 'https://financialmodelingprep.com/stable';

async function fmpFetch<T = any>(path: string): Promise<T | null> {
  try {
    const url = new URL(`${FMP_BASE}${path}`);
    url.searchParams.set('apikey', FMP_API_KEY);
    const res = await fetch(url.toString(), { cache: 'no-store' });
    if (!res.ok) {
      console.warn(`[fmp-api] ${path} → ${res.status}`);
      return null;
    }
    return (await res.json()) as T;
  } catch (err) {
    console.warn(`[fmp-api] ${path} failed:`, err);
    return null;
  }
}

async function fmpFetchArray(path: string): Promise<any[]> {
  const result = await fmpFetch(path);
  return Array.isArray(result) ? result : [];
}

function toYahooFields(row: any): Record<string, number> {
  const f: Record<string, number> = {};
  const set = (yahooName: string, fmpValue: any) => {
    if (typeof fmpValue === 'number' && !Number.isNaN(fmpValue)) {
      f[yahooName] = fmpValue;
    }
  };

  set('totalRevenue', row.revenue);
  set('grossProfit', row.grossProfit);
  set('operatingIncome', row.operatingIncome);
  set('netIncome', row.netIncome);
  set('EBITDA', row.ebitda);
  set('dilutedEPS', row.eps);
  set('totalAssets', row.totalAssets);
  set('totalLiabilitiesNetMinorityInterest', row.totalLiabilities);
  set('totalDebt', row.totalDebt);
  set('stockholdersEquity', row.totalStockholdersEquity);
  set('cashAndCashEquivalents', row.cashAndShortTermInvestments);
  set('operatingCashFlow', row.operatingCashFlow);
  set('capitalExpenditure', row.capitalExpenditure);
  set('freeCashFlow', row.freeCashFlow);
  set('commonStockDividendPaid', row.dividendsPaid);
  set('cashDividendsPaid', row.dividendsPaid);
  set('repurchaseOfCapitalStock', row.netRepurchase ?? row.repurchaseOfCapitalStock);

  return f;
}

function toStatementRows(rows: any[]): any[] {
  return rows.map((row) => ({
    date: row.date || row.filingDate || '',
    ...toYahooFields(row),
  }));
}

/** Everything fetched for one symbol, shaped to match RawYahooData so that
 * lib/2.data/*.ts and lib/3.tools/*.ts work unchanged. */
export async function fetchRawStockData(symbol: string): Promise<RawYahooData> {
  const [profile, quote, income, balance, cashflow, historical, news] =
    await Promise.all([
      fmpFetchArray(`/profile?symbol=${symbol}`),
      fmpFetchArray(`/quote?symbol=${symbol}`),
      fmpFetchArray(`/income-statement?symbol=${symbol}&period=annual`),
      fmpFetchArray(`/balance-sheet-statement?symbol=${symbol}&period=annual`),
      fmpFetchArray(`/cash-flow-statement?symbol=${symbol}&period=annual`),
      fmpFetch(`/historical-price-eod/${symbol}`),
      fmpFetchArray(`/news?symbol=${symbol}&limit=2`),
    ]);

  const prof = Array.isArray(profile) && profile.length > 0 ? profile[0] : {};
  const q = Array.isArray(quote) && quote.length > 0 ? quote[0] : {};

  if (!q?.price) {
    throw new Error(`No data found for "${symbol}"`);
  }

  const assetProfile: any = {};
  if (prof.sector) assetProfile.sector = prof.sector;
  if (prof.industry) assetProfile.industry = prof.industry;
  if (prof.description) assetProfile.longBusinessSummary = prof.description;

  const price: any = {};
  price.symbol = q.symbol || symbol;
  price.longName = q.companyName || q.name || symbol;
  price.shortName = q.companyName || q.name || symbol;
  price.regularMarketPrice = q.price;
  price.regularMarketChangePercent = q.changesPercentage;

  const summaryDetail: any = {};
  if (q.dividendYield != null) summaryDetail.dividendYield = q.dividendYield / 100;
  if (q.payoutRatio != null) summaryDetail.payoutRatio = q.payoutRatio / 100;
  if (q.fiftyTwoWeekHigh != null) summaryDetail.fiftyTwoWeekHigh = q.fiftyTwoWeekHigh;
  if (q.fiftyTwoWeekLow != null) summaryDetail.fiftyTwoWeekLow = q.fiftyTwoWeekLow;
  if (q.dividendPerShare != null) summaryDetail.trailingAnnualDividendRate = q.dividendPerShare;

  const defaultKeyStatistics: any = {};
  if (q.eps != null) defaultKeyStatistics.trailingEps = q.eps;

  const financialData: any = {};
  if (q.targetPrice != null) financialData.targetMeanPrice = q.targetPrice;

  const historicalArray = Array.isArray(historical?.historical) ? historical.historical : [];
  const quotes = historicalArray
    .filter((h: any) => h.close != null)
    .map((h: any) => ({
      date: h.date,
      close: h.close,
    }));

  const chart: any = {
    quotes,
    events: {
      dividends: [],
    },
  };

  const annual = {
    financials: toStatementRows(income),
    balanceSheet: toStatementRows(balance),
    cashFlow: toStatementRows(cashflow),
  };

  const quarterly = {
    financials: [],
    balanceSheet: [],
    cashFlow: [],
  };

  const newsArray = Array.isArray(news) ? news : [];
  const newsResult: any = {
    news: newsArray.map((n: any) => ({
      title: n.title,
      publisher: n.publisher ?? 'Unknown',
      providerPublishTime: n.publishedDate ? new Date(n.publishedDate).getTime() / 1000 : 0,
      link: n.url,
    })),
  };

  return {
    symbol,
    summary: {
      assetProfile,
      price,
      summaryDetail,
      defaultKeyStatistics,
      financialData,
      recommendationTrend: { trend: [] },
    },
    chart,
    annual,
    quarterly,
    news: newsResult,
  };
}