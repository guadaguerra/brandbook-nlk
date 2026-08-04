"use client";
import { Link } from "@/components/link";
import { cn } from "@/helpers/cn";
import { ChevronLeft, ChevronRight } from "lucide-react";
import type { Route } from "next";
import { useTranslations } from "next-intl";
import * as React from "react";
import { PaginationAlign, PaginationColor, PaginationSize, PaginationVariant } from "./types";
import { paginationItemVariants } from "./variants";

// Pagination hand-rolled (no Base UI per UI-SPEC — plain client component).
// Ejes: variant (pinta la página activa) × color (--ui-*, D-09) × size × align.
// Responsive: numeración completa en ≥sm; en mobile colapsa a "page / totalPages" para no
//   desbordar horizontalmente (contenedor w-full + flex-wrap como red de seguridad).
// Landmark + prev/next aria-labels via useTranslations("ui") keys ui.pagination.landmark/previous/next.
// Modo as-link (`href`): SSR-crawleable -- cada página numerada + prev/next renderizan <Link>
// en vez de <button onClick>; `onPageChange` pasa a ser opcional (T-14-16: `href` lo construye
// código del template con `Route` tipado, no input crudo de usuario).

const ICON_SIZE: Record<PaginationSize, string> = { xs: "size-3.5", sm: "size-4", md: "size-4", lg: "size-5", xl: "size-5" };

const ALIGN: Record<PaginationAlign, string> = { start: "justify-start", center: "justify-center", end: "justify-end" };

export interface PaginationProps extends Omit<React.ComponentProps<"nav">, "onChange"> {
	/** Página actual (1-indexed). */
	page: number;
	/** Total de páginas. */
	totalPages: number;
	/** Callback cuando el usuario cambia de página. Opcional cuando `href` está presente (navegación por URL, no por callback). */
	onPageChange?: (page: number) => void;
	/** Genera el href de cada página -- cuando está presente, Pagination renderiza <Link> en vez de <button onClick>, SSR-crawleable. */
	href?: (page: number) => Route;
	/** Cuántas páginas mostrar alrededor de la actual (default 1). */
	siblingCount?: number;
	/** Cuántas páginas mostrar en cada extremo (primera/última) antes de colapsar en "..." (default 1). */
	boundaryCount?: number;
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
// `boundaryCount` generaliza el "siempre 1 y totalPages" hardcodeado a N páginas por extremo (default 1, comportamiento preservado).
function buildPageRange(page: number, totalPages: number, siblingCount: number, boundaryCount: number): Array<number | "..."> {
	if (totalPages <= boundaryCount * 2 + siblingCount * 2 + 3) {
		return Array.from({ length: totalPages }, (_, i) => i + 1);
	}

	const left = Math.max(boundaryCount + 2, page - siblingCount);
	const right = Math.min(totalPages - boundaryCount - 1, page + siblingCount);
	const showLeftDots = left > boundaryCount + 2;
	const showRightDots = right < totalPages - boundaryCount - 1;

	const pages: Array<number | "..."> = [];
	for (let i = 1; i <= boundaryCount; i++) pages.push(i);
	if (showLeftDots) pages.push("...");
	for (let i = left; i <= right; i++) pages.push(i);
	if (showRightDots) pages.push("...");
	for (let i = totalPages - boundaryCount + 1; i <= totalPages; i++) pages.push(i);
	return pages;
}

export function Pagination({ page, totalPages, onPageChange, href, siblingCount = 1, boundaryCount = 1, variant, size = "md", color, align = "center", className, ref, ...props }: PaginationProps) {
	const t = useTranslations("ui");
	const pages = buildPageRange(page, totalPages, siblingCount, boundaryCount);
	const icon = ICON_SIZE[size];
	const hasPrev = page > 1;
	const hasNext = page < totalPages;

	return (
		<nav ref={ref} aria-label={t("pagination.landmark")} className={cn("flex w-full flex-wrap items-center gap-xs", ALIGN[align], color && `color-${color}`, className)} {...props}>
			{/* Prev */}
			{href ? (
				hasPrev ? (
					<Link
						href={href(page - 1)}
						aria-label={t("pagination.previous")}
						underline="none"
						className={cn(paginationItemVariants({ size, variant, active: false }), "border border-divider")}
					>
						<ChevronLeft className={icon} aria-hidden />
					</Link>
				) : (
					<span
						aria-label={t("pagination.previous")}
						aria-disabled="true"
						data-disabled
						className={cn(paginationItemVariants({ size, variant, active: false }), "border border-divider")}
					>
						<ChevronLeft className={icon} aria-hidden />
					</span>
				)
			) : (
				<button
					type="button"
					aria-label={t("pagination.previous")}
					disabled={page <= 1}
					onClick={() => onPageChange?.(page - 1)}
					className={cn(paginationItemVariants({ size, variant, active: false }), "border border-divider")}
				>
					<ChevronLeft className={icon} aria-hidden />
				</button>
			)}

			{/* Páginas numeradas — visibles en ≥sm; en mobile las reemplaza el indicador compacto */}
			<span className="hidden sm:contents">
				{pages.map((p, idx) =>
					p === "..." ? (
						<span key={`dots-${idx}`} aria-hidden className={cn(paginationItemVariants({ size, active: false }), "pointer-events-none text-foreground/70")}>
							&hellip;
						</span>
					) : href ? (
						<Link key={p} href={href(p)} aria-current={p === page ? "page" : undefined} underline="none" className={cn(paginationItemVariants({ size, variant, active: p === page }))}>
							{p}
						</Link>
					) : (
						<button
							key={p}
							type="button"
							aria-current={p === page ? "page" : undefined}
							onClick={() => onPageChange?.(p)}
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
			{href ? (
				hasNext ? (
					<Link
						href={href(page + 1)}
						aria-label={t("pagination.next")}
						underline="none"
						className={cn(paginationItemVariants({ size, variant, active: false }), "border border-divider")}
					>
						<ChevronRight className={icon} aria-hidden />
					</Link>
				) : (
					<span
						aria-label={t("pagination.next")}
						aria-disabled="true"
						data-disabled
						className={cn(paginationItemVariants({ size, variant, active: false }), "border border-divider")}
					>
						<ChevronRight className={icon} aria-hidden />
					</span>
				)
			) : (
				<button
					type="button"
					aria-label={t("pagination.next")}
					disabled={page >= totalPages}
					onClick={() => onPageChange?.(page + 1)}
					className={cn(paginationItemVariants({ size, variant, active: false }), "border border-divider")}
				>
					<ChevronRight className={icon} aria-hidden />
				</button>
			)}
		</nav>
	);
}
