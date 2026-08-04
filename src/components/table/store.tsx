"use client"; // createContext/use requieren boundary client explícito para que el barrel (index.ts) sea importable desde Server Components (RESEARCH.md Pitfall 6)
import { createContext, use, type ReactNode } from "react";

export type TableSectionState = "head" | "body" | "footer";

export const TableSectionContext = createContext<TableSectionState | null>(null);

// TableSectionProvider: wrapper Client Component sobre TableSectionContext.Provider. Server
// Components (TableHead/TableBody) NO pueden montar `<Context.Provider>` crudo directamente --
// Turbopack dev resuelve esa referencia como undefined al cruzar el boundary RSC (patrón oficial
// de Next.js: "Server Component -> Client Component wrapper -> Context.Provider").
export function TableSectionProvider({ value, children }: { value: TableSectionState; children: ReactNode }) {
	return <TableSectionContext.Provider value={value}>{children}</TableSectionContext.Provider>;
}

export const useTableSection = () => {
	const ctx = use(TableSectionContext);

	return ctx ?? "body";
};
