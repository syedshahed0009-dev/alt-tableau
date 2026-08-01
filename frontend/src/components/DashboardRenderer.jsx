import { useMemo, useState } from "react";
import FilterBar from "./FilterBar";
import Chart from "./Chart";
import { applyWhereClause, buildWhereClause } from "../lib/filterUtils";

export default function DashboardRenderer({ dashboard }) {
  const [activeValues, setActiveValues] = useState({});

  const handleChange = (field, value) => {
    setActiveValues((prev) => ({ ...prev, [field]: value }));
  };

  const whereClause = useMemo(
    () => buildWhereClause(dashboard.filters, activeValues),
    [dashboard.filters, activeValues]
  );

  return (
    <div className="dashboard">
      <h1 className="dashboard-title">{dashboard.title}</h1>
      <FilterBar filters={dashboard.filters} activeValues={activeValues} onChange={handleChange} />
      <div className="chart-grid">
        {dashboard.charts.map((chart) => (
          <Chart
            key={chart.title}
            title={chart.title}
            sql={applyWhereClause(chart.sql, whereClause)}
            spec={chart.spec}
          />
        ))}
      </div>
    </div>
  );
}
