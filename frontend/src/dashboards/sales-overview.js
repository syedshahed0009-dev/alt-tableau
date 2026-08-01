export default {
  slug: "sales-overview",
  title: "Sales Overview",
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
      title: "Revenue by Region",
      sql: "SELECT region, SUM(revenue) AS revenue FROM sample_sales {{where}} GROUP BY region ORDER BY region",
      spec: {
        mark: "bar",
        encoding: {
          x: { field: "region", type: "nominal" },
          y: { field: "revenue", type: "quantitative" },
        },
      },
    },
    {
      title: "Revenue by Product",
      sql: "SELECT product, SUM(revenue) AS revenue FROM sample_sales {{where}} GROUP BY product ORDER BY product",
      spec: {
        mark: "bar",
        encoding: {
          x: { field: "product", type: "nominal" },
          y: { field: "revenue", type: "quantitative" },
          color: { field: "product", type: "nominal" },
        },
      },
    },
    {
      title: "Revenue Trend by Year",
      sql: "SELECT year, SUM(revenue) AS revenue FROM sample_sales {{where}} GROUP BY year ORDER BY year",
      spec: {
        mark: { type: "line", point: true },
        encoding: {
          x: { field: "year", type: "ordinal" },
          y: { field: "revenue", type: "quantitative" },
        },
      },
    },
  ],
};
