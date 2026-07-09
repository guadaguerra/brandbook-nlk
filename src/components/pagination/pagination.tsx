"use client";
import { cn } from "@/helpers/cn";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useTranslations } from "next-intl";
import * as React from "react";
import { PaginationAlign, PaginationColor, PaginationSize, PaginationVariant } from "./types";
import { paginationItemVariants } from "./variants";

// Pagination hand-rolled (no Base UI per UI-SPEC — plain client component).
// Ejes: variant (pinta la página activa) × color (--ui-*, D-09) × size × align.
// Responsive: numeración completa en ≥sm; en mobile colapsa a "page / totalPages" para no
//   desbordar horizontalmente (contenedor w-full + flex-wrap como red de seguridad).
// Prev/next aria-labels via useTranslations("ui") keys ui.pagination.previous/next (D-20).

const ICON_SIZE: Record<PaginationSize, string> = { xs: "size-3.5", sm: "size-4", md: "size-4", lg: "size-5", xl: "size-5" };

const ALIGN: Record<PaginationAlign, string> = { start: "justify-start", center: "justify-center", end: "justify-end" };

export interface PaginationProps extends Omit<React.ComponentProps<"nav">, "onChange"> {
	/** Página actual (1-indexed). */
	page: number;
	/** Total de páginas. */
	totalPages: number;
	/** Callback cuando el usuario cambia de página. */
	onPageChange: (page: number) => void;
	/** Cuántas páginas mostrar alrededor de la actual (default 1). */
	siblingCount?: number;
	/** Estilo de la página activa (default "solid"). */
	variant?: PaginationVariant;
	/** Tamaño de los ítems (default "md" = 44px touch target). */
	size?: PaginationSize;
	/** Color axis override — agrega clase .color-* al root para cambiar --ui-bg/fg (D-09). */
	color?: PaginationColor;
	/** Alineación horizontal dentro del ancho disponible (default "center"). */
	align?: PaginationAlign;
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

export function Pagination({ page, totalPages, onPageChange, siblingCount = 1, variant, size = "md", color, align = "center", className, ref, ...props }: PaginationProps) {
	const t = useTranslations("ui");
	const pages = buildPageRange(page, totalPages, siblingCount);
	const icon = ICON_SIZE[size];

	return (
		<nav ref={ref} aria-label="pagination" className={cn("flex w-full flex-wrap items-center gap-xs", ALIGN[align], color && `color-${color}`, className)} {...props}>
			{/* Prev */}
			<button
				type="button"
				aria-label={t("pagination.previous")}
				disabled={page <= 1}
				onClick={() => onPageChange(page - 1)}
				className={cn(paginationItemVariants({ size, variant, active: false }), "border border-divider")}
			>
				<ChevronLeft className={icon} aria-hidden />
			</button>

			{/* Páginas numeradas — visibles en ≥sm; en mobile las reemplaza el indicador compacto */}
			<span className="hidden sm:contents">
				{pages.map((p, idx) =>
					p === "..." ? (
						<span key={`dots-${idx}`} aria-hidden className={cn(paginationItemVariants({ size, active: false }), "pointer-events-none text-foreground/70")}>
							&hellip;
						</span>
					) : (
						<button
							key={p}
							type="button"
							aria-current={p === page ? "page" : undefined}
							onClick={() => onPageChange(p)}
							className={cn(paginationItemVariants({ size, variant, active: p === page }))}
						>
							{p}
						</button>
					),
				)}
			</span>

			{/* Indicador compacto — sólo mobile (<sm): evita el overflow de la numeración completa */}
			<span className="flex items-center px-sm text-label font-medium text-foreground/70 select-none sm:hidden">
				{page} / {totalPages}
			</span>

			{/* Next */}
			<button
				type="button"
				aria-label={t("pagination.next")}
				disabled={page >= totalPages}
				onClick={() => onPageChange(page + 1)}
				className={cn(paginationItemVariants({ size, variant, active: false }), "border border-divider")}
			>
				<ChevronRight className={icon} aria-hidden />
			</button>
		</nav>
	);
}
