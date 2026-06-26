"use client";
import { Pagination } from "@/components/pagination";
import { cn } from "@/helpers/cn";
import { ColorUI } from "@/types/ui";
import * as React from "react";

// PaginatedTable: client wrapper that owns page state and composes the Pagination primitive.
// The static table parts (Table/TableHead/TableBody/etc.) are Server Components — this wrapper
// only adds the pagination control. Pass children as the static <table> tree.
// Separation ensures the static markup does NOT inherit "use client" (D-21 / Pitfall 5).

export interface PaginatedTableProps {
	/** Total number of rows across all pages. */
	totalRows: number;
	/** Rows per page (default 10). */
	pageSize?: number;
	/** Initial page (default 1). */
	defaultPage?: number;
	/** Controlled page (external state). */
	page?: number;
	/** Controlled page change callback (external state). */
	onPageChange?: (page: number) => void;
	/** How many siblings to show around current page (default 1). */
	siblingCount?: number;
	/** Color axis override for the Pagination control. */
	paginationColor?: ColorUI;
	/** Rendered table markup (the static parts). */
	children: React.ReactNode;
	/** Extra className for the wrapper div. */
	className?: string;
}

export function PaginatedTable({
	totalRows,
	pageSize = 10,
	defaultPage = 1,
	page: controlledPage,
	onPageChange,
	siblingCount = 1,
	paginationColor,
	children,
	className,
}: PaginatedTableProps) {
	const [internalPage, setInternalPage] = React.useState(defaultPage);
	const isControlled = controlledPage !== undefined;
	const activePage = isControlled ? controlledPage : internalPage;
	const totalPages = Math.max(1, Math.ceil(totalRows / pageSize));

	function handlePageChange(next: number) {
		if (!isControlled) setInternalPage(next);
		onPageChange?.(next);
	}

	return (
		<div className={cn("flex flex-col gap-md", className)}>
			{children}
			{totalPages > 1 && (
				<div className="flex justify-end">
					<Pagination page={activePage} totalPages={totalPages} onPageChange={handlePageChange} siblingCount={siblingCount} color={paginationColor} />
				</div>
			)}
		</div>
	);
}
