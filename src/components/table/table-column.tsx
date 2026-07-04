"use client";
import { cn } from "@/helpers/cn";
import * as React from "react";
import { useTableSection } from "./store";
import { tableColumnVariants } from "./variants";

export type ColumnType = "th" | "td";

export type TableColumnAlign = "start" | "center" | "end";

export type TableColumnProps<T extends ColumnType = "td"> = React.ComponentProps<T> & {
	column?: T;

	align?: TableColumnAlign;
};

export function TableColumn({ className, column, align, ref, ...props }: TableColumnProps) {
	const section = useTableSection();
	const Column = (column ?? section === "head") ? "th" : "td";

	return <Column ref={ref} className={cn(tableColumnVariants({ column: Column, align }), className)} {...props} />;
}
