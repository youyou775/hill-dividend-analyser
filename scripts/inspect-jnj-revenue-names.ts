async function inspectJnjRevenueNames(): Promise<void> {
    const response = await fetch('https://data.sec.gov/api/xbrl/companyfacts/CIK0000200406.json', {
        headers: { 'User-Agent': 'HalalDividendAnalyzer dev@example.com', Accept: 'application/json' },
    });
    const json: any = await response.json();
    const facts = json.facts?.['us-gaap'] ?? {};
    const names = Object.keys(facts).filter((name) => /Revenue|Sales|NetSales/i.test(name));
    console.log(JSON.stringify(names));
}

void inspectJnjRevenueNames();
