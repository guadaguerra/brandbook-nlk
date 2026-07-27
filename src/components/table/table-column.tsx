"use client";
import { cn } from "@/helpers/cn";
import { ChevronDown, ChevronUp } from "lucide-react";
import * as React from "react";
import { useTableSection } from "./store";
import type { ColumnType, TableColumnAlign, TableSortDirection } from "./types";
import { tableColumnVariants } from "./variants";

export type { ColumnType, TableColumnAlign, TableSortDirection } from "./types";

export type TableColumnProps<T extends ColumnType = "td"> = React.ComponentProps<T> & {
	column?: T;

	align?: TableColumnAlign;

	/** Dirección de sorting activa de la columna. Prop ausente (`undefined`) = columna no sorteable. `null` = sorteable, sin dirección activa. */
	sortDirection?: TableSortDirection;

	/** Callback disparado al click en el header sorteable. Table no gestiona estado de sorting — 100% controlado por el consumidor (D-17). */
	onSortChange?: () => void;
};

export function TableColumn({ className, column, align, sortDirection, onSortChange, ref, children, ...props }: TableColumnProps) {
	const section = useTableSection();
	const Column = column ?? (section === "head" ? "th" : "td");
	const isSortable = Column === "th" && sortDirection !== undefined;
	const ariaSort = sortDirection === "asc" ? "ascending" : sortDirection === "desc" ? "descending" : "none";
	const columnClassName = cn(tableColumnVariants({ column: Column, align }), className);
	const content =
		isSortable && onSortChange ? (
			<button type="button" onClick={onSortChange} className="inline-flex items-center gap-2xs">
				{children}
				{sortDirection === "asc" && <ChevronUp className="size-3" aria-hidden />}
				{sortDirection === "desc" && <ChevronDown className="size-3" aria-hidden />}
			</button>
		) : (
			children
		);

	if (isSortable) {
		return (
			<th ref={ref as React.Ref<HTMLTableCellElement>} scope="col" aria-sort={ariaSort} className={columnClassName} {...(props as React.ComponentProps<"th">)}>
				{content}
			</th>
		);
	}

	return (
		<Column ref={ref} className={columnClassName} {...props}>
			{content}
		</Column>
	);
}
