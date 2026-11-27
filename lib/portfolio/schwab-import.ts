export interface PortfolioHolding {
    symbol: string;
    description: string;
    shares: number;
    price: number;
    marketValue: number;
    costBasis: number;
    account: string;
    source: 'schwab';
}

export interface ImportedPortfolio {
    source: 'schwab';
    importedAt: string;
    holdings: PortfolioHolding[];
}

function normalizeHeader(value: string): string {
    return value
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, ' ')
        .trim()
        .replace(/\s+/g, ' ');
}

export function parseNumber(value: string | undefined): number {
    if (!value) return Number.NaN;
    let cleaned = value.trim();
    if (!cleaned || ['n/a', '--', '-'].includes(cleaned.toLowerCase())) return Number.NaN;

    const negative = /^\(.*\)$/.test(cleaned) || cleaned.startsWith('-');
    cleaned = cleaned.replace(/[()$,%\s]/g, '').replace(/,/g, '');
    const number = Number(cleaned);
    return Number.isFinite(number) ? (negative && number > 0 ? -number : number) : Number.NaN;
}

export function splitCsvRow(line: string): string[] {
    const cells: string[] = [];
    let cell = '';
    let quoted = false;

    for (let index = 0; index < line.length; index++) {
        const char = line[index];
        if (char === '"') {
            if (quoted && line[index + 1] === '"') {
                cell += '"';
                index++;
            } else {
                quoted = !quoted;
            }
        } else if (char === ',' && !quoted) {
            cells.push(cell.trim());
            cell = '';
        } else {
            cell += char;
        }
    }

    cells.push(cell.trim());
    return cells;
}

export function parseSchwabCsv(csvText: string): { holdings: PortfolioHolding[]; account: string } {
    const text = csvText.replace(/^\uFEFF/, '');
    const lines = text.replace(/\r/g, '').split('\n').filter((line) => line.trim());

    const accountMatch = text.match(/Positions for account\s+(.+?)\s+as of/i);
    const account = accountMatch?.[1]?.replace(/"/g, '').trim() || 'Schwab';

    let headerIndex = -1;
    let headerMap = new Map<string, number>();

    for (let index = 0; index < lines.length; index++) {
        const cells = splitCsvRow(lines[index]);
        const map = new Map(cells.map((cell, column) => [normalizeHeader(cell), column]));
        if (map.has('symbol') && (map.has('qty quantity') || map.has('quantity') || map.has('qty'))) {
            headerIndex = index;
            headerMap = map;
            break;
        }
    }

    if (headerIndex < 0) return { holdings: [], account };

    const get = (row: string[], names: string[]) => {
        for (const name of names) {
            const index = headerMap.get(normalizeHeader(name));
            if (index !== undefined) return row[index]?.trim() || '';
        }
        return '';
    };

    const holdings: PortfolioHolding[] = [];
    for (let index = headerIndex + 1; index < lines.length; index++) {
        const row = splitCsvRow(lines[index]);
        const symbol = get(row, ['Symbol']).replace(/[^A-Z0-9.^-]/gi, '').toUpperCase();
        if (!symbol) continue;

        const shares = parseNumber(get(row, ['Qty (Quantity)', 'Qty', 'Quantity']));
        const price = parseNumber(get(row, ['Price', 'Last Price']));
        const marketValue = parseNumber(get(row, ['Mkt Val (Market Value)', 'Market Value', 'Mkt Val']));
        const costBasis = parseNumber(get(row, ['Cost Basis']));

        if (!Number.isFinite(shares) || shares <= 0) continue;

        holdings.push({
            symbol,
            description: get(row, ['Description']) || symbol,
            shares,
            price: Number.isFinite(price) ? price : (Number.isFinite(marketValue) ? marketValue / shares : 0),
            marketValue: Number.isFinite(marketValue) ? marketValue : (Number.isFinite(price) ? price * shares : 0),
            costBasis: Number.isFinite(costBasis) ? costBasis : 0,
            account: get(row, ['Account Name', 'Account Number']) || account,
            source: 'schwab',
        });
    }

    return { holdings, account };
}
