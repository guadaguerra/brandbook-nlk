import { createContext, use } from "react";

export type TableSectionState = "head" | "body" | "footer";

export const TableSectionContext = createContext<TableSectionState | null>(null);

export const useTableSection = () => {
	const ctx = use(TableSectionContext);

	return ctx ?? "body";
};
