export default {
  slug: "revenue-per-unit",
  title: "Average Revenue per Unit",
  filters: [
    {
      field: "year",
      label: "Year",
      type: "select",
      optionsQuery: "SELECT DISTINCT year FROM sample_sales ORDER BY year",
    },
    {
      field: "region",
      label: "Region",
      type: "select",
      optionsQuery: "SELECT DISTINCT region FROM sample_sales ORDER BY region",
    },
  ],
  charts: [
    {
      title: "Average Revenue per Unit by Region",
      sql: "SELECT region, SUM(revenue)::DOUBLE / SUM(units) AS revenue_per_unit FROM sample_sales {{where}} GROUP BY region ORDER BY region",
      spec: {
        mark: "bar",
        encoding: {
          x: { field: "region", type: "nominal" },
          y: { field: "revenue_per_unit", type: "quantitative" },
        },
      },
    },
  ],
};
