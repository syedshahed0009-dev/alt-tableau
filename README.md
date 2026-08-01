# alt-tableau

An open-source, self-hosted alternative to Tableau — built to prove that an analyst
with access to Claude doesn't need Tableau's drag-and-drop GUI to build real
dashboards.

![Netflix Financial Performance dashboard](examples/screenshots/netflix-financial-performance.jpg)

## The idea

Tableau's core value is letting an analyst build a chart by dragging fields onto
shelves, no code required. This project replaces that interaction model entirely:
**the analyst describes the dashboard they want to Claude, and Claude writes it** —
as a small, plain-JS config file, against a deliberately simple and consistent stack.

There is **no AI chat feature built into this app** and **no LLM call anywhere at
runtime**. Claude is used the same way any engineer uses Claude Code against any
repo — externally, while authoring dashboard files. The proof of concept lives in
[`examples/prompts.md`](examples/prompts.md): four real dashboards, each built from a
natural-language prompt, with the prompt recorded next to the result — including a
6-chart Netflix financial performance dashboard (revenue, subscribers, and ARPU by
region, 2019–2024) where the generated numbers were cross-checked against real
disclosed figures and a genuine data-quality issue in the source CSV was caught and
documented rather than papered over.

## Stack

- **DuckDB** — embedded, in-process analytical database. Uploaded CSV/Excel files
  become queryable tables, no separate DB server required.
- **FastAPI** — a thin backend: upload a file, introspect the schema, run a
  read-only SQL query. That's the entire API surface.
- **React + Vite + react-vega (Vega-Lite)** — renders dashboards from declarative
  config files; no custom charting code needed per dashboard.
- **Dashboard-as-code** — a dashboard is one JS object (title, filters, charts).
  See [`CLAUDE.md`](CLAUDE.md) for the full format and conventions.

## Quickstart

### Option A: docker-compose

```bash
docker-compose up --build
```

- Frontend: http://localhost:5173
- Backend: http://localhost:8000

### Option B: run locally

```bash
# backend
cd backend
python3 -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --reload

# frontend (separate terminal)
cd frontend
npm install
npm run dev
```

Then open http://localhost:5173, go to **Upload data**, and upload
[`examples/sample_sales.csv`](examples/sample_sales.csv) to try the first three
example dashboards, or upload
[`examples/netflix_revenue_updated.csv`](examples/netflix_revenue_updated.csv) to try
the `netflix-financial-performance` dashboard — or upload your own CSV/Excel file.
Uploading a file named `<name>.csv` creates a table called `<name>` (lowercased,
non-alphanumeric characters replaced with `_`), so the filename matters if you want
an existing dashboard config to find it.

## Building a new dashboard

1. Upload your data on the **Upload data** page and note the table name it creates.
2. Open Claude Code in this repo and describe the dashboard you want — Claude will
   follow the conventions in [`CLAUDE.md`](CLAUDE.md) to write a new config file
   under `frontend/src/dashboards/` and register it.
3. Refresh — the dashboard appears at `/dashboards/<slug>`.

No React knowledge required to review the result: a dashboard config is just a list
of filters and `{ sql, spec }` pairs (see
[`frontend/src/dashboards/sales-overview.js`](frontend/src/dashboards/sales-overview.js)
for a working example).

## Repository layout

```
backend/     FastAPI + DuckDB — upload, schema, query endpoints
frontend/    React + Vite — dashboard renderer, filter bar, upload page
examples/    Sample dataset + the actual prompts used to build the example dashboards
CLAUDE.md    Conventions Claude follows when authoring a new dashboard
```

## Status

This is a proof-of-concept, not a production Tableau replacement. It covers CSV/Excel
ingestion, SQL-backed charts, and cross-filtered dashboards. It intentionally does not
(yet) cover auth, row-level security, live database connections, or Tableau's
calculated-field/LOD engine — see [`CLAUDE.md`](CLAUDE.md) for what the SQL layer can
already express.
