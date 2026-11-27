# Roadmap

Working log + task breakdown, kept small and specific on purpose — each
unchecked item should be doable in one focused session without needing the
full history of the project. Read `ARCHITECTURE.md` first for how the
pieces fit together.

## Done

- [x] Single-stock dashboard: halal + dividend screening, dividend growth,
      profitability, sensitivity analysis, financial statements — as 5 tabs
      under `/stock/*`.
- [x] Yahoo Finance data layer (`lib/yahoo-api.ts`) with sample-data fallback
      (`lib/mock-data.ts`) on any error.
- [x] Dividend scoring redesigned: payout ratio + FCF coverage (safety) and
      dividend/FCF CAGR vs. a benchmark growth rate (quality) — yield
      dropped from scoring entirely (see `lib/screening.ts`).
- [x] Left sidebar navigation (`components/Sidebar.tsx`) replacing the old
      horizontal tab bar; the 5 stock-analysis tabs are now real routes
      sharing one fetch via `StockDataContext`.
- [x] Stub pages + sidebar entries for all 5 planned portfolio-level pages,
      each with its intended scope written out as a checklist (in the stub
      page itself and mirrored below).
- [x] `ARCHITECTURE.md` written up, in particular the data-provider
      decoupling point and the "how to add a page" workflow.
- [x] Consistent scoring UI everywhere: `components/ui.tsx`'s `ScoredRow` /
      `StatusBadge` pattern (label, value, colored vs.-benchmark hint, plus
      an overall Healthy/Mixed/Poor badge) now used on the Halal card,
      Dividend card, Dividend Growth tab, Profitability tab, Sensitivity
      tab, and the Overview summary cards — not just the Halal card.
      `lib/screening.ts` gained `scoreProfitability()` and
      `scoreValuation()` alongside the existing `screenHalal()` /
      `screenDividend()`, all following the same pattern.
- [x] Data layer split: `lib/yahoo-api.ts` only calls Yahoo and returns the
      raw responses; `lib/tools/` (`FundamentalsTools`, `MarketTools`) holds
      the reusable conversion classes; each `lib/data/*.ts` file (one per
      `components/stock/*/` file) converts the values its own page needs.
      `lib/get-stock-data.ts` wires them together. Removed dead
      `revenueByYear`, and the speculative `annualXxx` name guesses and
      "Shape B" parsing (neither ever appeared in real logs).
- [x] `npm run test:data` — 52 checks over the tools and all five converters
      with Yahoo-shaped fixtures, no network (`scripts/test-calculators.ts`).
- [x] Font sizes scaled up a tier across the whole app (base body 13px→15px,
      and every `text-[Npx]` utility bumped proportionally) now that the
      sidebar + routed-pages layout has more room per page than the old
      single-screen-everything design.
- [x] Import Portfolio (`/portfolio/import`) — robust Schwab CSV upload
      with drag-and-drop/file picker, real holdings parser, review table,
      and localStorage persistence. Verified against the 2026-11-15
      Schwab export: 50 holdings parsed successfully.

## Next up, in a sensible order

Each of these is independent enough to be its own session. The order below
is a suggestion (import unlocks the portfolio pages; the screener is the
most self-contained) — feel free to reorder.

### 1. Portfolio Diversification (`/portfolio/diversification`) — built
- [x] Read holdings from the shared portfolio import context.
- [x] Merge duplicate symbols across accounts and calculate market-value allocation.
- [x] Fetch each holding through the existing stock API with bounded concurrency.
- [x] Show sector, industry, market-cap tier, and geographic allocation cards.
- [x] Flag portfolio and holding concentration risk.
- [x] Provide a scrollable holdings table with live/historical stock metadata.

### 2. Purification (`/portfolio/purification`) — built
Depends on: Import Portfolio. Builds directly on existing screening work.
- [x] Per holding: `purification amount = shares × dividend per share × haramEarningsRatio`.
- [x] Aggregate across the portfolio and expose dated dividend payment events.
- [x] Persist paid-vs-outstanding amounts in localStorage by tax year.
- [x] Display a visible approximation and Shariah-advisor disclaimer.

### 3. Portfolio Income & Growth (`/portfolio/income`) — built
Depends on: Import Portfolio.
- [x] Aggregate current annual income: `sum(shares × annualDividend)` across holdings.
- [x] Project portfolio income over five years using each holding's dividend CAGR.
- [x] Build an income calendar from dated dividend payment events.
- [x] Rank holdings dragging down growth by dividend CAGR and dividend status.

### 4. Top 10 Discounted Stocks (`/screener`) — built
Different dependency: needs a *ticker universe* to screen, not an imported portfolio.
- [x] Use a hardcoded curated list of US large-cap candidates.
- [x] Fetch the universe in throttled batches of four with a short delay.
- [x] Rank positive fair-value discounts and filter non-halal and poor-dividend candidates.
- [x] Cache the Top 10 result in memory for 15 minutes and support forced refresh.

## Longer-term / not yet scoped

- Shareable per-symbol URLs for the stock-analysis tabs (e.g.
  `/stock/AAPL/overview`) — noted as a nice-to-have in `ARCHITECTURE.md`,
  not currently planned in detail.
- A real peer/index benchmark for `dividendGrowthBenchmark` /
  `fcfGrowthBenchmark` in `lib/screening.ts`, instead of the current fixed
  6% placeholder constants.
- Broader tests. `npm run test:data` covers the tools and the five
  `lib/data/*.ts` converters, but `lib/screening.ts` (pure functions, the Halal/dividend/
  profitability/valuation scoring) has no direct tests yet, nor do the
  formatters in `lib/utils.ts` (`isMissing`, `formatPercent`, etc.). The
  harness is a plain script with a `check()` helper — migrating it to
  Vitest/Jest later is straightforward if a real test runner is wanted.
- `fetchRawStockData` itself is still only verifiable against live Yahoo
  data. Saving one real `[yahoo-api] raw sample` response as a fixture would
  let the tests use true Yahoo output instead of hand-built look-alikes.
