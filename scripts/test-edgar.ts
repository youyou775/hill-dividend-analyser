import { fetchRawStockData } from '../lib/1.api/edgar-api';

async function main(): Promise<void> {
    for (const symbol of ['AAPL', 'MSFT', 'JNJ', 'KO', 'O']) {
        const raw = await fetchRawStockData(symbol);

        const financial = raw.annual.financials.map((row: any) => {
            const date = row.date instanceof Date ? row.date : new Date(row.date);
            return {
                year: date.getUTCFullYear(),
                revenue: row.totalRevenue,
                grossProfit: row.grossProfit,
                eps: row.dilutedEPS,
            };
        });

        const cashFlow = raw.annual.cashFlow.map((row: any) => {
            const date = row.date instanceof Date ? row.date : new Date(row.date);
            return {
                year: date.getUTCFullYear(),
                operatingCashFlow: row.operatingCashFlow,
                capitalExpenditure: row.capitalExpenditure,
                freeCashFlow: row.freeCashFlow,
            };
        });

        console.log(JSON.stringify({
            symbol,
            statementRows: financial.length,
            revenueValues: financial.filter((x) => typeof x.revenue === 'number').length,
            grossProfitValues: financial.filter((x) => typeof x.grossProfit === 'number' && x.grossProfit > 0).length,
            epsValues: financial.filter((x) => typeof x.eps === 'number').length,
            fcfValues: cashFlow.filter((x) => typeof x.freeCashFlow === 'number').length,
            first: financial[0],
            last: financial.at(-1),
            missingRevenueYears: symbol === 'JNJ' ? financial.filter((x) => typeof x.revenue !== 'number').map((x) => x.year) : undefined,
            missingGrossProfitYears: symbol === 'JNJ' ? financial.filter((x) => typeof x.grossProfit !== 'number' || x.grossProfit <= 0).map((x) => x.year) : undefined,
            missingFcfYears: symbol === 'JNJ' ? cashFlow.filter((x) => typeof x.freeCashFlow !== 'number').map((x) => x.year) : undefined,
        }));

        await new Promise((resolve) => setTimeout(resolve, 1500));
    }
}

void main();
