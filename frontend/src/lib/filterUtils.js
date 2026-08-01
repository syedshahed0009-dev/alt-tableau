function quote(value) {
  if (typeof value === "number") return String(value);
  return `'${String(value).replace(/'/g, "''")}'`;
}

export function buildWhereClause(filters, activeValues) {
  const conditions = (filters || [])
    .filter((f) => {
      const v = activeValues[f.field];
      return v !== undefined && v !== null && v !== "";
    })
    .map((f) => `"${f.field}" = ${quote(activeValues[f.field])}`);

  if (conditions.length === 0) return "";
  return `WHERE ${conditions.join(" AND ")}`;
}

export function applyWhereClause(sqlTemplate, whereClause) {
  return sqlTemplate.split("{{where}}").join(whereClause);
}
