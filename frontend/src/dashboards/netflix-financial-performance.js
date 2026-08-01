// Data: Netflix quarterly revenue/subscribers/ARPU by region, 2019-2024
// (netflix_revenue_updated). Netflix's "Global Revenue" includes legacy US DVD
// revenue that is NOT broken out by region, so it will not equal the sum of the
// four regional streaming figures below — the "Legacy DVD & Other Revenue" chart
// makes that gap explicit instead of hiding it.
//
// Note: the source data has a quality issue in the quarter ending 2023-12-31 —
// its UCAN Streaming Revenue figure is an exact duplicate of the prior year's
// same-quarter value, which produces a visible spike in the DVD/Other chart. Left
// as-is rather than silently "corrected," since it's a real property of the data.

const REGIONAL_CTE = `
WITH regional AS (
  SELECT
    strftime(strptime("Date", '%d-%m-%Y'), '%Y-%m-%d') AS date,
    CAST(right("Date", 4) AS INTEGER) AS year,
    "UCAN Streaming Revenue" AS UCAN_revenue,
    "EMEA Streaming Revenue" AS EMEA_revenue,
    "LATM Streaming Revenue" AS LATM_revenue,
    "APAC Streaming Revenue" AS APAC_revenue,
    "UCAN Members" AS UCAN_members,
    "EMEA  Members" AS EMEA_members,
    "LATM Members" AS LATM_members,
    "APAC Members" AS APAC_members,
    "UCAN ARPU" AS UCAN_arpu,
    "EMEA ARPU" AS EMEA_arpu,
    "LATM  ARPU" AS LATM_arpu,
    "APAC  ARPU" AS APAC_arpu
  FROM netflix_revenue_updated
),
long AS (
  SELECT date, year, 'UCAN' AS region, UCAN_revenue AS revenue, UCAN_members AS members, UCAN_arpu AS arpu FROM regional
  UNION ALL SELECT date, year, 'EMEA', EMEA_revenue, EMEA_members, EMEA_arpu FROM regional
  UNION ALL SELECT date, year, 'LATAM', LATM_revenue, LATM_members, LATM_arpu FROM regional
  UNION ALL SELECT date, year, 'APAC', APAC_revenue, APAC_members, APAC_arpu FROM regional
)`;

export default {
  slug: "netflix-financial-performance",
  title: "Netflix Financial Performance (2019–2024)",
  filters: [
    {
      field: "year",
      label: "Year",
      type: "select",
      optionsQuery:
        'SELECT DISTINCT CAST(right("Date", 4) AS INTEGER) AS year FROM netflix_revenue_updated ORDER BY year',
    },
  ],
  charts: [
    {
      title: "Total Company Revenue",
      sql: `
        WITH base AS (
          SELECT
            strftime(strptime("Date", '%d-%m-%Y'), '%Y-%m-%d') AS date,
            CAST(right("Date", 4) AS INTEGER) AS year,
            "Global Revenue" AS global_revenue
          FROM netflix_revenue_updated
        )
        SELECT date, global_revenue FROM base {{where}} ORDER BY date
      `,
      spec: {
        transform: [{ calculate: "datum.global_revenue / 1e9", as: "revenue_b" }],
        mark: { type: "line", point: true, color: "#E50914" },
        encoding: {
          x: { field: "date", type: "temporal", title: "Quarter" },
          y: { field: "revenue_b", type: "quantitative", title: "Revenue ($B)" },
          tooltip: [
            { field: "date", type: "temporal", title: "Quarter" },
            { field: "revenue_b", type: "quantitative", title: "Revenue ($B)", format: ".2f" },
          ],
        },
      },
    },
    {
      title: "Global Paid Memberships",
      sql: `
        WITH base AS (
          SELECT
            strftime(strptime("Date", '%d-%m-%Y'), '%Y-%m-%d') AS date,
            CAST(right("Date", 4) AS INTEGER) AS year,
            "Netflix Streaming Memberships" AS memberships
          FROM netflix_revenue_updated
        )
        SELECT date, memberships FROM base {{where}} ORDER BY date
      `,
      spec: {
        transform: [{ calculate: "datum.memberships / 1e6", as: "members_m" }],
        mark: { type: "line", point: true, color: "#221f1f" },
        encoding: {
          x: { field: "date", type: "temporal", title: "Quarter" },
          y: { field: "members_m", type: "quantitative", title: "Paid Memberships (M)" },
          tooltip: [
            { field: "date", type: "temporal", title: "Quarter" },
            { field: "members_m", type: "quantitative", title: "Members (M)", format: ".1f" },
          ],
        },
      },
    },
    {
      title: "Streaming Revenue by Region",
      sql: `${REGIONAL_CTE}
        SELECT date, region, revenue FROM long {{where}} ORDER BY date, region
      `,
      spec: {
        transform: [{ calculate: "datum.revenue / 1e9", as: "revenue_b" }],
        mark: "area",
        encoding: {
          x: { field: "date", type: "temporal", title: "Quarter" },
          y: { field: "revenue_b", type: "quantitative", title: "Streaming Revenue ($B)", stack: true },
          color: { field: "region", type: "nominal", title: "Region" },
          tooltip: [
            { field: "region", type: "nominal" },
            { field: "revenue_b", type: "quantitative", title: "Revenue ($B)", format: ".2f" },
          ],
        },
      },
    },
    {
      title: "Total Revenue vs. Streaming Revenue by Region",
      sql: `
        WITH regional AS (
          SELECT
            strftime(strptime("Date", '%d-%m-%Y'), '%Y-%m-%d') AS date,
            CAST(right("Date", 4) AS INTEGER) AS year,
            "Global Revenue" AS global_revenue,
            "UCAN Streaming Revenue" AS UCAN_revenue,
            "EMEA Streaming Revenue" AS EMEA_revenue,
            "LATM Streaming Revenue" AS LATM_revenue,
            "APAC Streaming Revenue" AS APAC_revenue
          FROM netflix_revenue_updated
        ),
        long AS (
          SELECT date, year, 'UCAN' AS series, UCAN_revenue AS revenue FROM regional
          UNION ALL SELECT date, year, 'EMEA', EMEA_revenue FROM regional
          UNION ALL SELECT date, year, 'LATAM', LATM_revenue FROM regional
          UNION ALL SELECT date, year, 'APAC', APAC_revenue FROM regional
          UNION ALL SELECT date, year, 'Total Company Revenue', global_revenue FROM regional
        )
        SELECT date, series, revenue FROM long {{where}} ORDER BY date, series
      `,
      spec: {
        transform: [{ calculate: "datum.revenue / 1e9", as: "revenue_b" }],
        encoding: {
          x: { field: "date", type: "temporal", title: "Quarter" },
        },
        resolve: { scale: { y: "independent" } },
        layer: [
          {
            transform: [{ filter: "datum.series != 'Total Company Revenue'" }],
            mark: "bar",
            encoding: {
              y: {
                field: "revenue_b",
                type: "quantitative",
                title: "Streaming Revenue ($B)",
                stack: true,
                axis: { orient: "left" },
              },
              color: { field: "series", type: "nominal", title: "Region" },
              tooltip: [
                { field: "series", type: "nominal", title: "Region" },
                { field: "revenue_b", type: "quantitative", title: "Revenue ($B)", format: ".2f" },
              ],
            },
          },
          {
            transform: [{ filter: "datum.series == 'Total Company Revenue'" }],
            mark: { type: "line", point: true, color: "#E50914", strokeWidth: 2.5 },
            encoding: {
              y: {
                field: "revenue_b",
                type: "quantitative",
                title: "Total Company Revenue ($B)",
                axis: { orient: "right", titleColor: "#E50914" },
              },
              tooltip: [
                { field: "date", type: "temporal", title: "Quarter" },
                { field: "revenue_b", type: "quantitative", title: "Total Revenue ($B)", format: ".2f" },
              ],
            },
          },
        ],
      },
    },
    {
      title: "Subscribers by Region",
      sql: `${REGIONAL_CTE}
        SELECT date, region, members FROM long {{where}} ORDER BY date, region
      `,
      spec: {
        transform: [{ calculate: "datum.members / 1e6", as: "members_m" }],
        mark: "area",
        encoding: {
          x: { field: "date", type: "temporal", title: "Quarter" },
          y: { field: "members_m", type: "quantitative", title: "Members (M)", stack: true },
          color: { field: "region", type: "nominal", title: "Region" },
          tooltip: [
            { field: "region", type: "nominal" },
            { field: "members_m", type: "quantitative", title: "Members (M)", format: ".1f" },
          ],
        },
      },
    },
    {
      title: "ARPU by Region",
      sql: `${REGIONAL_CTE}
        SELECT date, region, arpu FROM long {{where}} ORDER BY date, region
      `,
      spec: {
        mark: { type: "line", point: true },
        encoding: {
          x: { field: "date", type: "temporal", title: "Quarter" },
          y: { field: "arpu", type: "quantitative", title: "ARPU ($/month)" },
          color: { field: "region", type: "nominal", title: "Region" },
          tooltip: [
            { field: "region", type: "nominal" },
            { field: "arpu", type: "quantitative", title: "ARPU ($)", format: ".2f" },
          ],
        },
      },
    },
    {
      title: "Legacy DVD & Other Revenue (Global − Streaming Regions)",
      sql: `
        WITH base AS (
          SELECT
            strftime(strptime("Date", '%d-%m-%Y'), '%Y-%m-%d') AS date,
            CAST(right("Date", 4) AS INTEGER) AS year,
            "Global Revenue" - ("UCAN Streaming Revenue" + "EMEA Streaming Revenue" + "LATM Streaming Revenue" + "APAC Streaming Revenue") AS dvd_and_other_revenue
          FROM netflix_revenue_updated
        )
        SELECT date, dvd_and_other_revenue FROM base {{where}} ORDER BY date
      `,
      spec: {
        transform: [{ calculate: "datum.dvd_and_other_revenue / 1e6", as: "dvd_m" }],
        mark: { type: "area", color: "#b3131b", opacity: 0.6 },
        encoding: {
          x: { field: "date", type: "temporal", title: "Quarter" },
          y: { field: "dvd_m", type: "quantitative", title: "DVD & Other Revenue ($M)" },
          tooltip: [
            { field: "date", type: "temporal", title: "Quarter" },
            { field: "dvd_m", type: "quantitative", title: "$M", format: ".1f" },
          ],
        },
      },
    },
  ],
};
