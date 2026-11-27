const tags = [
    'Revenues',
    'RevenueFromContractWithCustomerExcludingAssessedTax',
    'SalesRevenueNet',
    'RevenueFromContractWithCustomersExcludingAssessedTax',
];

async function inspectMicrosoftRevenueConcepts(): Promise<void> {
    for (const tag of tags) {
        const response = await fetch(
            `https://data.sec.gov/api/xbrl/companyconcept/CIK0000789019/us-gaap/${tag}.json`,
            {
                headers: {
                    'User-Agent': 'HalalDividendAnalyzer dev@example.com',
                    Accept: 'application/json',
                },
            }
        );

        if (!response.ok) {
            console.log(tag, response.status);
            continue;
        }

        const json: any = await response.json();
        const units = Object.keys(json.units || {});
        const values: any[] = [];

        for (const unit of units) {
            for (const entry of json.units[unit] || []) {
                if (entry.form === '10-K') {
                    values.push({ unit, end: entry.end, val: entry.val, fy: entry.fy, fp: entry.fp });
                }
            }
        }

        console.log(tag, JSON.stringify(values.slice(-12)));
        await new Promise((resolve) => setTimeout(resolve, 1200));
    }
}

inspectMicrosoftRevenueConcepts();
