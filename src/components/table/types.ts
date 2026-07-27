export type ColumnType = "th" | "td";

export type TableColumnAlign = "start" | "center" | "end";

/** `null` = sorteable pero sin dirección activa. `undefined` (prop ausente) = columna no sorteable. */
export type TableSortDirection = "asc" | "desc" | null;
