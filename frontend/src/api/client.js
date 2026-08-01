const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || "http://localhost:8000";

async function handleResponse(res) {
  if (!res.ok) {
    let detail = res.statusText;
    try {
      const body = await res.json();
      detail = body.detail || detail;
    } catch {
      // response body wasn't JSON, fall back to statusText
    }
    throw new Error(detail);
  }
  return res.json();
}

export async function uploadFile(file) {
  const formData = new FormData();
  formData.append("file", file);
  const res = await fetch(`${API_BASE_URL}/api/upload`, {
    method: "POST",
    body: formData,
  });
  return handleResponse(res);
}

export async function getSchema() {
  const res = await fetch(`${API_BASE_URL}/api/schema`);
  return handleResponse(res);
}

export async function runQuery(sql) {
  const res = await fetch(`${API_BASE_URL}/api/query`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ sql }),
  });
  return handleResponse(res);
}

export function rowsToRecords(columns, rows) {
  return rows.map((row) => Object.fromEntries(columns.map((c, i) => [c, row[i]])));
}
