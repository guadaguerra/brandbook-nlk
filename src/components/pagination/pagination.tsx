"use client";
import { cn } from "@/helpers/cn";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useTranslations } from "next-intl";
import * as React from "react";
import { PaginationColor } from "./types";
import { paginationItemVariants } from "./variants";

// Pagination hand-rolled (no Base UI per UI-SPEC — plain client component).
// Current page tintada con accent (--ui-bg, primario por default, sobrerideable con .color-*).
// Prev/next aria-labels via useTranslations("ui") keys ui.pagination.previous/next (D-20).
// Ítems cumplen 44px touch target mínimo (WCAG 2.5.8).

export interface PaginationProps extends Omit<React.ComponentProps<"nav">, "onChange"> {
	/** Página actual (1-indexed). */
	page: number;
	/** Total de páginas. */
	totalPages: number;
	/** Callback cuando el usuario cambia de página. */
	onPageChange: (page: number) => void;
	/** Cuántas páginas mostrar alrededor de la actual (default 1). */
	siblingCount?: number;
	/** Color axis override — agrega clase .color-* al root para cambiar --ui-bg/fg (D-09). */
	color?: PaginationColor;
}

// Genera el array de páginas + "..." para mostrar en la paginación.
function buildPageRange(page: number, totalPages: number, siblingCount: number): Array<number | "..."> {
	if (totalPages <= 7) {
		return Array.from({ length: totalPages }, (_, i) => i + 1);
	}

	const left = Math.max(2, page - siblingCount);
	const right = Math.min(totalPages - 1, page + siblingCount);
	const showLeftDots = left > 2;
	const showRightDots = right < totalPages - 1;

	const pages: Array<number | "..."> = [1];
	if (showLeftDots) pages.push("...");
	for (let i = left; i <= right; i++) pages.push(i);
	if (showRightDots) pages.push("...");
	pages.push(totalPages);
	return pages;
}

export function Pagination({ page, totalPages, onPageChange, siblingCount = 1, color, className, ref, ...props }: PaginationProps) {
	const t = useTranslations("ui");
	const pages = buildPageRange(page, totalPages, siblingCount);

	return (
		<nav ref={ref} aria-label="pagination" className={cn(color && `color-${color}`, "flex items-center gap-xs", className)} {...props}>
			{/* Prev */}
			<button
				type="button"
				aria-label={t("pagination.previous")}
				disabled={page <= 1}
				onClick={() => onPageChange(page - 1)}
				className={cn(paginationItemVariants({ variant: "outline" }))}
			>
				<ChevronLeft className="size-4" aria-hidden />
			</button>

			{/* Páginas */}
			{pages.map((p, idx) =>
				p === "..." ? (
					<span
						key={`dots-${idx}`}
						aria-hidden
						className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center text-label text-foreground/70 select-none"
					>
						&hellip;
					</span>
				) : (
					<button
						key={p}
						type="button"
						aria-current={p === page ? "page" : undefined}
						onClick={() => onPageChange(p)}
						className={cn(paginationItemVariants({ variant: p === page ? "active" : "ghost" }))}
					>
						{p}
					</button>
				),
			)}

			{/* Next */}
			<button
				type="button"
				aria-label={t("pagination.next")}
				disabled={page >= totalPages}
				onClick={() => onPageChange(page + 1)}
				className={cn(paginationItemVariants({ variant: "outline" }))}
			>
				<ChevronRight className="size-4" aria-hidden />
			</button>
		</nav>
	);
}
