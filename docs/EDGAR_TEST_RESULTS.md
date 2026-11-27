# EDGAR and Hybrid Provider Test Results

Test date: 2026-11-22

## Purpose

Record live and offline API-provider tests for the SEC EDGAR / Yahoo hybrid implementation in `lib/1.api/edgar-api.ts`.

Run the live test with:

```bash
npm run test:edgar
```

Run deterministic calculator tests with:

```bash
npm run test:data
```

## Live five-stock verification

The live test in `scripts/test-edgar.ts` requests AAPL, MSFT, JNJ, KO, and O through `fetchRawStockData()` and reports:

- annual statement-row count
- revenue values
- positive gross-profit values
- diluted EPS values
- derived free-cash-flow values
- first and last mapped fiscal period

Latest verified output:

| Stock | Statement Rows | Revenue Values | Gross Profit Values | EPS Values | FCF Values |
|---|---:|---:|---:|---:|---:|
| AAPL | 11 raw merged rows | 10 | 10 | 11 | 11 |
| MSFT | 11 raw merged rows | 11 | 11 | 11 | 11 |
| JNJ | 10 | 8 | 8 | 10 | 9 |
| KO | 10 | 10 | 10 | 10 | 10 |
| O | 10 | 9 | 4 merged | 10 | 4 merged |

AAPL/MSFT raw rows can include a 2026 value; downstream `FundamentalsTools.annualPeriods()` removes the current incomplete calendar year. The record therefore distinguishes raw provider coverage from the complete periods exposed by the app.

### JNJ-specific live findings

- JNJ reports 10 annual statement rows, but only 8 revenue values and 8 positive gross-profit values.
- Live test result: missing revenue years are 2015 and 2016.
- Live test result: missing gross-profit years are 2015 and 2016.
- Live test result: missing FCF is 2015.
- JNJ FCF is available for 2016–2025 in the live result because operating cash flow and property/plant/equipment spending are present.
- JNJ's restated XBRL facts can contain conflicting `fy`, `fp`, and `end` values across filings. The provider must not synthesize or backfill those missing values from unrelated years.
- Period-end grouping is preferred over fiscal-label grouping in the adapter to avoid shifting JNJ rows across calendar periods.

## Earlier SEC coverage test

Before the hybrid implementation, live EDGAR checks confirmed CIK resolution for:

- AAPL: `0000320193`
- MSFT: `0000789019`
- JNJ: `0000200406`
- KO: `0000021344`
- O / Realty Income: `000726728`

The initial test also hit SEC HTTP `429` responses during repeated detailed company-concept probes. A 429 is a rate-limit response, not evidence that a metric is absent.

## Mapping findings

### Revenue

Preferred concepts include:

1. `Revenues`
2. `RevenueFromContractWithCustomerExcludingAssessedTax`
3. `RevenueFromContractWithCustomersExcludingAssessedTax`
4. `SalesRevenueNet`
5. `SalesRevenueGoodsNet`
6. `RentalIncomeNet`
7. `RentalRevenue`
8. `RevenueNet`
9. `Revenue`

Microsoft's live payload exposed `RevenueFromContractWithCustomerExcludingAssessedTax` and `Revenues`; it was missing a generic 10-year annual sales map until preferred concept selection was corrected.

JNJ live concepts include `SalesRevenueGoodsNet` and `RevenueFromContractWithCustomerExcludingAssessedTax`. Both concepts contain restated entries and do not provide complete revenue/gross-profit coverage for 2015–2016. Missing JNJ fields remain missing or may be filled only from a verified Yahoo field in the same fiscal year; the provider must not interpolate or borrow another year's value.

### Gross profit

- Prefer reported `GrossProfit`.
- If absent, use `revenue - cost` only when both values are nonnegative.
- Never emit a synthesized negative gross-profit value.
- Cost fallbacks include `CostOfRevenue`, `CostOfGoodsAndServicesSold`, `CostOfGoodsSold`, and `CostOfSales`.

### EPS

- Prefer `EarningsPerShareDiluted`.
- Common units are `USD/shares` and `USD-per-shares`.
- Fallback is net income divided by `WeightedAverageNumberOfDilutedSharesOutstanding`.
- Live five-stock verification returned 10 EPS values for every stock.

### Free cash flow

Formula:

```text
freeCashFlow = operatingCashFlow - abs(capitalExpenditure)
```

Capital-expenditure fallbacks include property, plant and equipment, productive assets, purchases, and real-estate/acquisition concepts.

Live mapping status:

- AAPL: complete in the merged live check
- MSFT: complete in the merged live check
- JNJ: 9 of 10 annual values
- KO: 10 of 10 annual values
- O: 4 of 10 values from the field merge; REIT XBRL tag coverage remains company-specific

## Provider merge behavior

EDGAR is primary for annual fundamentals. Yahoo remains the source for:

- current quote and name
- 52-week values
- monthly chart prices
- Yahoo dividend events
- Yahoo news
- fallback fields missing from SEC XBRL

Both annual statement sets are merged by fiscal-year end, field-by-field. A Yahoo field fills only a missing EDGAR field in that year.

## Known failures and limitations

- SEC `429` responses are possible and must be cached/retried.
- SEC company-facts payloads can contain restatements, quarter-like entries, amended filings, and duplicate fiscal-year values.
- XBRL concept coverage differs substantially by issuer.
- `10-K/A` and `10-K` facts must be deduplicated and preferred by filing/end date rather than blindly grouped by `fy`.
- EDGAR does not replace Yahoo for live market quotes or clean dividend-event history.
- Browser requests to `data.sec.gov` are not supported; provider calls remain server-side.
- A missing result means no verified XBRL concept was found, not that the metric does not exist.

## Deterministic regression suite

`npm run test:data` passed all 52 existing checks on 2026-11-22.

Coverage includes:

- shallow Yahoo history
- quarterly fill-in
- current-year exclusion
- fiscal period-end price matching
- missing-window behavior
- CAGR conventions
- dividend and FCF calculations
- exact `StockData` field coverage

## Hardening requirements

Before deployment:

1. Set `SEC_USER_AGENT` to a real app name and contact address.
2. Add persistent SEC response caching, not only process-memory caching.
3. Pace SEC requests and serialize them.
4. Treat partial field coverage as partial data, never as zero data.
5. Add explicit O/REIT capex/reinvestment XBRL concepts as findings are verified.

### JNJ-specific findings

- 2015–2025 can contain 10 period-end rows, but 2015 and 2016 revenue/gross-profit coverage may remain incomplete.
- JNJ FCF should come from operating cash flow minus payments to acquire property, plant and equipment.
- A 2015 or 2016 missing JNJ metric must not be fabricated; Yahoo field merge may fill a field only when Yahoo has a verified value.
