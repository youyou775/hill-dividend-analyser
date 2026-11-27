async function inspectJnjRevenueFacts(): Promise<void> {
    const tags = [
        'SalesRevenueGoodsNet',
        'RevenueFromContractWithCustomerExcludingAssessedTax',
        'RevenueFromContractWithCustomersExcludingAssessedTax',
    ];

    for (const tag of tags) {
        const response = await fetch(`https://data.sec.gov/api/xbrl/companyconcept/CIK0000200406/us-gaap/${tag}.json`, {
            headers: { 'User-Agent': 'HalalDividendAnalyzer dev@example.com', Accept: 'application/json' },
        });
        if (!response.ok) {
            console.log(tag, response.status);
            continue;
        }

        const json: any = await response.json();
        const rows: any[] = [];
        for (const unit of Object.keys(json.units ?? {})) {
            for (const entry of json.units[unit] ?? []) {
                if (entry.form === '10-K' || entry.form === '10-K/A') {
                    rows.push({ end: entry.end, val: entry.val, fy: entry.fy, fp: entry.fp, form: entry.form, filed: entry.filed });
                }
            }
        }

        console.log(tag, JSON.stringify(rows.slice(-40)));
    }
}

void inspectJnjRevenueFacts();
