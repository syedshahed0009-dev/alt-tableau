import { useState } from "react";
import { Link } from "react-router-dom";
import { uploadFile } from "../api/client";

export default function UploadPage() {
  const [status, setStatus] = useState("idle");
  const [error, setError] = useState(null);
  const [result, setResult] = useState(null);

  const handleFileChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setStatus("uploading");
    setError(null);
    try {
      const res = await uploadFile(file);
      setResult(res);
      setStatus("done");
    } catch (err) {
      setError(err.message);
      setStatus("error");
    }
  };

  return (
    <div className="page">
      <h1>Upload data</h1>
      <p className="page-subtitle">
        Upload a CSV or Excel file to load it into the local DuckDB warehouse as a
        table. Once uploaded, reference the table name in a dashboard config's SQL.
      </p>

      <input type="file" accept=".csv,.xlsx,.xls" onChange={handleFileChange} />

      {status === "uploading" && <p>Uploading…</p>}
      {status === "error" && <p className="chart-error">Error: {error}</p>}

      {status === "done" && result && (
        <div className="upload-result">
          <p>
            Loaded table <code>{result.table_name}</code> — {result.row_count} rows.
          </p>
          <table className="preview-table">
            <thead>
              <tr>
                {result.columns.map((c) => (
                  <th key={c.name}>
                    {c.name} <span className="col-type">({c.type})</span>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {result.preview.map((row, i) => (
                <tr key={i}>
                  {result.columns.map((c) => (
                    <td key={c.name}>{String(row[c.name] ?? "")}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
          <p>
            Now go build a dashboard config against <code>{result.table_name}</code>{" "}
            (see <code>CLAUDE.md</code>), or check <Link to="/">existing dashboards</Link>.
          </p>
        </div>
      )}
    </div>
  );
}
