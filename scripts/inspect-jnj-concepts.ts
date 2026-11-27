async function inspectJnjConcepts(): Promise<void> {
    const response = await fetch('https://data.sec.gov/api/xbrl/companyfacts/CIK0000200406.json', {
        headers: { 'User-Agent': 'HalalDividendAnalyzer dev@example.com', Accept: 'application/json' },
    });
    const json: any = await response.json();
    const facts = json.facts?.['us-gaap'] ?? {};
    const tags = [
        'Revenues', 'Revenue', 'SalesRevenueNet', 'RevenueFromContractWithCustomers',
        'GrossProfit', 'CostOfRevenue', 'CostOfGoodsSold', 'CostOfSales',
        'NetCashProvidedByUsedInOperatingActivities',
        'PaymentsToAcquirePropertyPlantAndEquipment', 'PaymentsToAcquireProductiveAssets', 'PurchasesOfPropertyPlantAndEquipment',
    ];

    for (const tag of tags) {
        const fact = facts[tag];
        const rows: any[] = [];
        for (const unit of Object.keys(fact?.units ?? {})) {
            for (const entry of fact.units[unit] ?? []) {
                if (entry.form !== '10-K' && entry.form !== '10-K/A') continue;
                if (typeof entry.val !== 'number') continue;
                if (entry.end && entry.end >= '2014-01-01') {
                    rows.push({ end: entry.end, val: entry.val, fy: entry.fy, fp: entry.fp, form: entry.form, filed: entry.filed });
                }
            }
        }
        const lastByYear = new Map<number, any>();
        for (const row of rows) {
            const year = row.fp === 'FY' && typeof row.fy === 'number' ? row.fy : Number(row.end.slice(0, 4));
            const old = lastByYear.get(year);
            if (!old || String(row.filed) > String(old.filed)) lastByYear.set(year, row);
        }
        console.log(tag, JSON.stringify([...lastByYear.entries()].sort((a, b) => a[0] - b[0]).slice(-12)));
    }
}

void inspectJnjConcepts();
