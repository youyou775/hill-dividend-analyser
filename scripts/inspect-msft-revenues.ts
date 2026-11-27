async function inspectMicrosoftRevenuesConcept(): Promise<void> {
    const response = await fetch('https://data.sec.gov/api/xbrl/companyconcept/CIK0000789019/us-gaap/Revenues.json', {
        headers: { 'User-Agent': 'HalalDividendAnalyzer dev@example.com', Accept: 'application/json' },
    });
    const json: any = await response.json();
    const entries: any[] = (json.units?.USD || []).filter((entry: any) => entry.form === '10-K');

    const annual = new Map<number, any[]>();
    for (const entry of entries) {
        const year = new Date(`${entry.end}T00:00:00Z`).getUTCFullYear();
        annual.set(year, [...(annual.get(year) || []), entry]);
    }

    for (const [year, values] of [...annual].sort((a, b) => a[0] - b[0]).slice(-12)) {
        console.log(year, JSON.stringify(values.map((value) => ({ end: value.end, val: value.val, fp: value.fp, fy: value.fy, filed: value.filed }))));
    }
}

void inspectMicrosoftRevenuesConcept();
