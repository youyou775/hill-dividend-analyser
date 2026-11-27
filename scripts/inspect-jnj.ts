async function inspectJnj(): Promise<void> {
    const response = await fetch('https://data.sec.gov/api/xbrl/companyfacts/CIK0000200406.json', {
        headers: { 'User-Agent': 'HalalDividendAnalyzer dev@example.com', Accept: 'application/json' },
    });
    if (!response.ok) {
        console.log(JSON.stringify({ status: response.status }));
        return;
    }

    const json: any = await response.json();
    const facts = json.facts?.['us-gaap'] ?? {};
    const patterns = [
        /Revenue|Sales/i,
        /CostOfRevenue|CostOfSales|CostOfGoods|GrossProfit/i,
        /NetCashProvidedByUsedInOperatingActivities/i,
        /Payments.*(Property|Equipment)|Purchases.*Property|Capital/i,
    ];

    for (const pattern of patterns) {
        const names = Object.keys(facts).filter((name) => pattern.test(name));
        const output: any[] = [];

        for (const name of names.slice(0, 30)) {
            const units = Object.keys(facts[name]?.units ?? {});
            for (const unit of units) {
                const entries = (facts[name].units[unit] ?? [])
                    .filter((entry: any) => entry.form === '10-K' || entry.form === '10-K/A')
                    .filter((entry: any) => entry.end?.startsWith('2014') || entry.end?.startsWith('2015') || entry.end?.startsWith('2016') || entry.end?.startsWith('2017') || entry.end?.startsWith('2018') || entry.end?.startsWith('2019') || entry.end?.startsWith('2020') || entry.end?.startsWith('2021') || entry.end?.startsWith('2022') || entry.end?.startsWith('2023') || entry.end?.startsWith('2024') || entry.end?.startsWith('2025'))
                    .slice(-20)
                    .map((entry: any) => ({ end: entry.end, val: entry.val, fy: entry.fy, fp: entry.fp, form: entry.form, filed: entry.filed }));
                if (entries.length) output.push({ name, unit, entries });
            }
        }

        console.log(JSON.stringify(output, null, 2));
    }
}

void inspectJnj();
