import io

import pandas as pd
from fastapi import FastAPI, File, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware

from app import db
from app.models import QueryRequest, QueryResponse, SchemaResponse, UploadResponse

app = FastAPI(title="alt-tableau backend")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/health")
def health():
    return {"status": "ok"}


@app.post("/api/upload", response_model=UploadResponse)
async def upload(file: UploadFile = File(...)):
    contents = await file.read()
    if not contents:
        raise HTTPException(status_code=400, detail="Uploaded file is empty.")

    filename = file.filename or "upload"
    try:
        if filename.lower().endswith((".xlsx", ".xls")):
            df = pd.read_excel(io.BytesIO(contents))
        else:
            df = pd.read_csv(io.BytesIO(contents))
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"Could not parse file: {e}")

    if df.empty:
        raise HTTPException(status_code=400, detail="File contains no rows.")

    df.columns = [str(c).strip() for c in df.columns]
    table_name = db.table_name_from_filename(filename)
    db.load_dataframe(table_name, df)

    schema = db.get_schema()[table_name]
    preview = df.head(10).where(pd.notnull(df.head(10)), None).to_dict(orient="records")

    return UploadResponse(
        table_name=table_name,
        row_count=schema["row_count"],
        columns=schema["columns"],
        preview=preview,
    )


@app.get("/api/schema", response_model=SchemaResponse)
def get_schema():
    return SchemaResponse(tables=db.get_schema())


@app.post("/api/query", response_model=QueryResponse)
def query(req: QueryRequest):
    try:
        columns, rows = db.run_query(req.sql)
    except db.UnsafeQueryError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"Query failed: {e}")
    return QueryResponse(columns=columns, rows=rows)
