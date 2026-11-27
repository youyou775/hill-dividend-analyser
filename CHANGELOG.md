# Changelog

All notable changes to the Halal Dividend Analyzer are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

## - 2026-11-26

### Added

- Next.js 14 (App Router) + TypeScript + Tailwind CSS + Recharts port of the
  original Python/Dash MVP — Shariah-compliance + dividend-health screening
  dashboard (see [`ARCHITECTURE.md`](./ARCHITECTURE.md)).
- Stock analysis tabs under `/stock/*`: Overview, Dividend Growth, Profitability,
  Sensitivity, and Financial Statements.
- **Portfolio Tools:** Full `/portfolio/*` suite including Diversification,
  Purification, Income tracking, 10 Best Buys, and Portfolio Import.
- **Mobile UI:** Dedicated phone view mode for smaller viewports.
- **SEC EDGAR Integration:** Implemented a new financial data pipeline using the
  SEC EDGAR API (free forever, commercially friendly, and requires no data
  license), alongside `yahoo-finance2` fallback handling.
- **Branding:** Integrated official app name and logo assets across the UI.
- Offline fixtures test suite (`scripts/test-calculators.ts`, `npm run test:data`,
  52 checks) plus unit test coverage for multi-stock queries and calculations.
- Modular `lib/` layer by call-stack order: entry → API → data converters → tools
  → screening → utils → types → mock fallback.
- `isMissing()` null/undefined/NaN handling, CAGR helpers, and memoized
  `FundamentalsTools.annualPeriods()` per request via WeakMap.

### Fixed

- **10-Year Historical Data:** Resolved an issue where 10-year stock charts and
  metrics failed to render for most tickers due to missing data gaps.
- Current (incomplete) calendar year excluded from annual fundamentals/dividend charts.
- PE ratios now use each period's actual fiscal-year-end date instead of assuming December 31.
- "5yr"/"10yr" now consistently mean "N data points" (was 6 vs 10).

## - 2026-11-12

### Added

- Initial public commit pushed to `main` on
  `https://github.com/youyou775/halal-dividend-analyzer.git`.
- All source files committed (65 files): `app/`, `components/`, `lib/`,
  `scripts/`, config files, and docs (`ARCHITECTURE.md`, `README.md`, `ROADMAP.md`).
- `.gitignore` excludes `node_modules`, `.next`, `out`, `build`, `.env*`, `*.log`,
  and `.DS_Store`.

[unreleased]: https://github.com
: https://github.com
: https://github.com
