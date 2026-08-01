import { useEffect, useState } from "react";
import { VegaEmbed } from "react-vega";
import { runQuery, rowsToRecords } from "../api/client";

export default function Chart({ title, sql, spec }) {
  const [state, setState] = useState({ status: "loading", data: null, error: null });

  useEffect(() => {
    let cancelled = false;
    setState({ status: "loading", data: null, error: null });

    runQuery(sql)
      .then(({ columns, rows }) => {
        if (cancelled) return;
        setState({ status: "ready", data: rowsToRecords(columns, rows), error: null });
      })
      .catch((err) => {
        if (cancelled) return;
        setState({ status: "error", data: null, error: err.message });
      });

    return () => {
      cancelled = true;
    };
  }, [sql]);

  return (
    <div className="chart-card">
      {title && <h3 className="chart-title">{title}</h3>}
      {state.status === "loading" && <div className="chart-status">Loading…</div>}
      {state.status === "error" && (
        <div className="chart-status chart-error">Error: {state.error}</div>
      )}
      {state.status === "ready" && state.data.length === 0 && (
        <div className="chart-status">No data for the current filters.</div>
      )}
      {state.status === "ready" && state.data.length > 0 && (
        <VegaEmbed
          style={{ width: "100%" }}
          spec={{
            ...spec,
            width: "container",
            autosize: { type: "fit", contains: "padding" },
            data: { values: state.data },
          }}
          options={{ mode: "vega-lite", actions: false }}
        />
      )}
    </div>
  );
}
