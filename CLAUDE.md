# alt-tableau — conventions for building dashboards with Claude

This repo is an open-source, "dashboard-as-code" alternative to Tableau. There is no
drag-and-drop chart builder and no in-app AI chat feature. Instead: an analyst
describes the dashboard they want to Claude (Claude Code / claude.ai, pointed at this
repo), and Claude writes a **dashboard config file** following the conventions below.
No other code should normally need to change to add a new dashboard.

## Stack

- **Backend**: FastAPI + DuckDB (`backend/`). DuckDB is the query engine; uploaded
  CSV/Excel files become DuckDB tables.
- **Frontend**: React + Vite (`frontend/`), plain JavaScript. Charts are rendered with
  `react-vega` (Vega-Lite specs) via a generic `DashboardRenderer` component.
- There is **no LLM call at runtime** anywhere in this app. Claude is only used
  externally, by the analyst, to author dashboard config files.

## How to find out what data is available

Before writing SQL, check what tables/columns exist:

```
GET http://localhost:8000/api/schema
```

Returns `{"tables": {"<table_name>": {"columns": [{"name", "type"}, ...], "row_count": N}}}`.
Table names come from the uploaded filename (lowercased, non-alphanumeric characters
replaced with `_`) — e.g. uploading `Q1 Sales.csv` creates table `q1_sales`.

You can also try a query directly:

```
POST http://localhost:8000/api/query
Content-Type: application/json

{"sql": "SELECT * FROM <table_name> LIMIT 5"}
```

Only single, read-only `SELECT`/`WITH` statements are allowed (no `INSERT`, `UPDATE`,
`DELETE`, `DROP`, multiple statements, etc.) — the backend rejects anything else with
a 400 error.

## The dashboard config format

A dashboard is a single default-exported JS object in `frontend/src/dashboards/<slug>.js`:

```js
export default {
  slug: "sales-overview",       // must match the filename (no .js) and be URL-safe
  title: "Sales Overview",      // shown as the page heading

  // Optional. Each filter renders a dropdown populated by `optionsQuery`.
  // Selecting a value adds `"<field>" = <value>` to every chart's {{where}} clause.
  filters: [
    {
      field: "region",                 // must match a column name used in chart SQL
      label: "Region",                 // shown as the dropdown label
      type: "select",                  // only "select" is supported currently
      optionsQuery: "SELECT DISTINCT region FROM sample_sales ORDER BY region",
    },
  ],

  // One or more charts, rendered in a grid.
  charts: [
    {
      title: "Revenue by Region",
      // {{where}} is replaced with "" or "WHERE <field> = <value> AND ..." based on
      // active filters. Write the SQL so it's valid with {{where}} removed entirely.
      sql: "SELECT region, SUM(revenue) AS revenue FROM sample_sales {{where}} GROUP BY region ORDER BY region",
      // A Vega-Lite spec, minus the `data` key — the renderer injects query results
      // as `data.values` automatically. See https://vega.github.io/vega-lite/docs/.
      spec: {
        mark: "bar",
        encoding: {
          x: { field: "region", type: "nominal" },
          y: { field: "revenue", type: "quantitative" },
        },
      },
    },
  ],
};
```

Then register it in `frontend/src/dashboards/index.js`:

```js
import salesOverview from "./sales-overview";
import myNewDashboard from "./my-new-dashboard"; // add this line

const dashboards = [salesOverview, myNewDashboard]; // and this
```

That's it — no other file needs to change. The dashboard becomes visible at
`/dashboards/<slug>` and in the dashboard list on `/`.

## Rules for writing chart SQL

- Reference only tables/columns confirmed via `GET /api/schema`.
- Always include `{{where}}` in the SQL exactly where a `WHERE` clause would go if
  present (i.e. after the `FROM`/`JOIN` clauses, before `GROUP BY`/`ORDER BY`). It is
  substituted with either `""` or `"WHERE ... AND ..."` — the surrounding SQL must be
  valid either way.
- Every `filters[].field` used in `optionsQuery` should also appear as a plain column
  reference in the tables used by the dashboard's charts, since the filter is applied
  as `"<field>" = <value>` verbatim.
- Aggregate with standard SQL (`GROUP BY`, `SUM`, `AVG`, `COUNT`, window functions,
  etc.) — DuckDB supports the full standard SQL surface plus many analytical
  extensions.

## Worked example

Prompt: *"Build a dashboard showing average order value by month for the
`orders` table, with a filter on `channel`."*

1. Call `GET /api/schema`, confirm `orders` has columns `order_date`, `channel`,
   `order_total`.
2. Create `frontend/src/dashboards/order-value-by-month.js`:

```js
export default {
  slug: "order-value-by-month",
  title: "Average Order Value by Month",
  filters: [
    {
      field: "channel",
      label: "Channel",
      type: "select",
      optionsQuery: "SELECT DISTINCT channel FROM orders ORDER BY channel",
    },
  ],
  charts: [
    {
      title: "Average Order Value by Month",
      sql: "SELECT date_trunc('month', order_date) AS month, AVG(order_total) AS avg_order_value FROM orders {{where}} GROUP BY month ORDER BY month",
      spec: {
        mark: { type: "line", point: true },
        encoding: {
          x: { field: "month", type: "temporal" },
          y: { field: "avg_order_value", type: "quantitative" },
        },
      },
    },
  ],
};
```

3. Add the import + registration line to `frontend/src/dashboards/index.js`.

See `examples/prompts.md` for real prompts used to build the example dashboards in
this repo, and `frontend/src/dashboards/sales-overview.js` for a working reference
implementation with two filters and three charts.
