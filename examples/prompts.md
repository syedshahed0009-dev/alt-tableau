# Example dashboards built by prompting Claude

This is the actual proof of concept: each dashboard below was produced by giving
Claude (pointed at this repo, with `CLAUDE.md` as its only guidance on the stack) the
natural-language prompt shown, against a table created by uploading a CSV on the
Upload page (`examples/sample_sales.csv` for #1–3, `examples/netflix_revenue_updated.csv`
for #4). No hand-written React or manual chart configuration was involved beyond what
Claude generated.

## 1. Sales Overview (`sales-overview.js`)

> Build a dashboard called "Sales Overview" showing revenue by region, revenue by
> product, and a revenue trend by year. Add filters for year and region.

Result: `frontend/src/dashboards/sales-overview.js` — 2 filters (`year`, `region`), 3
charts (bar, bar, line).

## 2. Units Sold by Product (`units-by-product.js`)

> Build a dashboard showing total units sold by product, with a filter for year.

Result: `frontend/src/dashboards/units-by-product.js` — 1 filter (`year`), 1 bar
chart colored by product.

## 3. Average Revenue per Unit (`revenue-per-unit.js`)

> Build a dashboard showing average revenue per unit by region, with filters for both
> year and region.

Result: `frontend/src/dashboards/revenue-per-unit.js` — 2 filters (`year`, `region`),
1 bar chart computing `SUM(revenue) / SUM(units)` per region.

## 4. Netflix Financial Performance (`netflix-financial-performance.js`)

> I uploaded a netflix dataset csv. Let's build a dashboard config. The sample ones
> you built are way too simple to be impressive. Build an impressive real dashboard
> with this data.

The analyst then supplied the dataset's data dictionary in a follow-up message,
including a critical detail: Netflix's "Global Revenue" includes legacy US DVD
revenue that is *not* broken out by region, so it will not equal the sum of the four
regional streaming figures — and gave the known annual gap ($297M in 2019 down to
~$0 by 2024) as a fact to check work against.

Result: `frontend/src/dashboards/netflix-financial-performance.js` — 1 filter
(`year`), 7 charts against the uploaded `netflix_revenue_updated` table (quarterly,
2019–2024): total company revenue, global paid memberships, streaming revenue by
region (stacked area), a combined "Total Revenue vs. Streaming Revenue by Region"
overlay, subscribers by region (stacked area), ARPU by region, and a "Legacy DVD &
Other Revenue" chart computed as `Global Revenue − SUM(regional streaming revenue)`.

A follow-up prompt asked for the overlay chart specifically:

> Total company revenue and streaming revenue by region — overlay them in one chart.

That chart is a single query (one `UNION ALL` branch per region plus a
`'Total Company Revenue'` branch reusing the same `Global Revenue` column), rendered
as a two-layer Vega-Lite spec: a stacked area for the four regions plus a bold line
for the total on a shared y-axis — so the DVD/other-revenue gap is visible directly,
without a separate chart.

This one is the strongest proof point in the repo, because the numbers were
independently checked, not just plotted:

- Before writing any chart SQL, the computed DVD/other revenue gap was queried
  per-year and compared against the analyst-supplied figures — it matched exactly
  for 2019 ($297,217,000), 2020, 2021, 2022, and Q1 2023 ($31,502,000).
- That same query surfaced a real data-quality issue in the source CSV: the quarter
  ending 2023-12-31 has a UCAN Streaming Revenue value that's an exact duplicate of
  the same quarter one year earlier, producing a visible anomalous spike in the DVD
  chart. This was left in and called out rather than silently "fixed," since
  altering source data without knowing the actual cause isn't defensible.
- Column names in the raw CSV are inconsistent (`"EMEA  Members"` and
  `"LATM  ARPU"` have a double space, most others have one) — every query was run
  against `POST /api/query` and checked before being placed in the config file,
  exactly as `CLAUDE.md` prescribes.

## What Claude actually did for each one

1. Called `GET /api/schema` to confirm the `sample_sales` table's columns
   (`year`, `region`, `product`, `revenue`, `units`) before writing any SQL.
2. Wrote a new config file under `frontend/src/dashboards/` following the schema
   documented in `CLAUDE.md` — title, filters (each with an `optionsQuery`), and
   charts (each with a `{{where}}`-templated SQL query and a Vega-Lite spec).
3. Added one import line and one array entry to `frontend/src/dashboards/index.js`.

No other files changed. This is the whole "authoring" workflow — an analyst never
opens a chart-building GUI; they describe the dashboard and review the generated
config file.
