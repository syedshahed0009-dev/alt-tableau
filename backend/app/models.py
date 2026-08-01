from typing import Any

from pydantic import BaseModel


class QueryRequest(BaseModel):
    sql: str


class QueryResponse(BaseModel):
    columns: list[str]
    rows: list[list[Any]]


class UploadResponse(BaseModel):
    table_name: str
    row_count: int
    columns: list[dict]
    preview: list[dict]


class ColumnInfo(BaseModel):
    name: str
    type: str


class TableSchema(BaseModel):
    columns: list[ColumnInfo]
    row_count: int


class SchemaResponse(BaseModel):
    tables: dict[str, TableSchema]
