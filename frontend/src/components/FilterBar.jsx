import { useEffect, useState } from "react";
import { runQuery, rowsToRecords } from "../api/client";

export default function FilterBar({ filters, activeValues, onChange }) {
  const [optionsByField, setOptionsByField] = useState({});

  useEffect(() => {
    let cancelled = false;
    (filters || []).forEach((f) => {
      runQuery(f.optionsQuery)
        .then(({ columns, rows }) => {
          if (cancelled) return;
          const records = rowsToRecords(columns, rows);
          const values = records.map((r) => r[columns[0]]);
          setOptionsByField((prev) => ({ ...prev, [f.field]: values }));
        })
        .catch(() => {
          if (cancelled) return;
          setOptionsByField((prev) => ({ ...prev, [f.field]: [] }));
        });
    });
    return () => {
      cancelled = true;
    };
  }, [filters]);

  if (!filters || filters.length === 0) return null;

  return (
    <div className="filter-bar">
      {filters.map((f) => (
        <label key={f.field} className="filter-item">
          <span className="filter-label">{f.label}</span>
          <select
            value={activeValues[f.field] ?? ""}
            onChange={(e) => onChange(f.field, e.target.value)}
          >
            <option value="">All</option>
            {(optionsByField[f.field] || []).map((opt) => (
              <option key={String(opt)} value={opt}>
                {String(opt)}
              </option>
            ))}
          </select>
        </label>
      ))}
    </div>
  );
}
