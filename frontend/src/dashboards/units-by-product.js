export default {
  slug: "units-by-product",
  title: "Units Sold by Product",
  filters: [
    {
      field: "year",
      label: "Year",
      type: "select",
      optionsQuery: "SELECT DISTINCT year FROM sample_sales ORDER BY year",
    },
  ],
  charts: [
    {
      title: "Units Sold by Product",
      sql: "SELECT product, SUM(units) AS units FROM sample_sales {{where}} GROUP BY product ORDER BY product",
      spec: {
        mark: "bar",
        encoding: {
          x: { field: "product", type: "nominal" },
          y: { field: "units", type: "quantitative" },
          color: { field: "product", type: "nominal" },
        },
      },
    },
  ],
};
