"use client";
import { Button } from "@/components/button";
import { Pagination, PaginationAlign, PaginationColor, PaginationSize, PaginationVariant } from "@/components/pagination";
import type { Route } from "next";
import { useState } from "react";
import { Example, Section } from "./common";

const VARIANTS: PaginationVariant[] = ["solid", "outline", "soft", "glass"];
const COLORS: PaginationColor[] = ["default", "primary", "secondary", "accent", "success", "warning", "danger", "info"];
const SIZES: PaginationSize[] = ["xs", "sm", "md", "lg", "xl"];
const ALIGNS: PaginationAlign[] = ["start", "center", "end"];

export function PaginationSection() {
	const [page, setPage] = useState(3);

	return (
		<Section title="Pagination">
			<Example title="Interactivo" description={`Estado controlado: página ${page} / 10.`}>
				<Pagination page={page} totalPages={10} onPageChange={setPage} />
			</Example>

			<Example title="Variantes" description="Eje variant con la página activa = 3: solid · outline · soft · glass.">
				<div className="space-y-sm">
					{VARIANTS.map((variant) => (
						<div key={variant} className="space-y-2xs">
							<p className="text-label text-foreground/70 capitalize">{variant}</p>
							<Pagination page={3} totalPages={10} onPageChange={() => {}} variant={variant} color="primary" align="start" />
						</div>
					))}
				</div>
			</Example>

			<Example title="Colores" description="Eje color sobre la variante por defecto.">
				<div className="space-y-sm">
					{COLORS.map((color) => (
						<div key={color} className="space-y-2xs">
							<p className="text-label text-foreground/70 capitalize">{color}</p>
							<Pagination page={3} totalPages={10} onPageChange={() => {}} color={color} align="start" />
						</div>
					))}
				</div>
			</Example>

			<Example title="Tamaños" description="Eje size: xs · sm · md · lg · xl.">
				<div className="space-y-sm">
					{SIZES.map((size) => (
						<div key={size} className="space-y-2xs">
							<p className="text-label text-foreground/70">{size}</p>
							<Pagination page={3} totalPages={10} onPageChange={() => {}} size={size} color="primary" align="start" />
						</div>
					))}
				</div>
			</Example>

			<Example title="Alineación" description="Eje align dentro de un contenedor w-full: start · center · end.">
				<div className="space-y-sm">
					{ALIGNS.map((align) => (
						<div key={align} className="space-y-2xs">
							<p className="text-label text-foreground/70">{align}</p>
							<Pagination page={3} totalPages={10} onPageChange={() => {}} color="primary" align={align} />
						</div>
					))}
				</div>
			</Example>

			<Example title="Responsive" description="Achicá el viewport (&lt;640px) para ver el modo compacto « page / totalPages ».">
				<Pagination page={7} totalPages={24} onPageChange={() => {}} color="primary" siblingCount={2} />
			</Example>

			<Example title="Alturas alineadas con Button" description="Pagination size='md' (h-10) junto a Button size='md' (h-10) -- misma altura visual, hit-area ≥44px preservado vía pseudo-elemento invisible (D-11).">
				<div className="flex items-center gap-md">
					<Button size="md" color="primary">
						Button md
					</Button>
					<Pagination page={3} totalPages={10} onPageChange={() => {}} size="md" color="primary" align="start" className="w-auto" />
				</div>
			</Example>

			<Example title="boundaryCount" description="Cuántas páginas fijas se muestran en cada extremo antes de colapsar en «...» (default 1).">
				<div className="space-y-sm">
					{[0, 1, 2].map((boundaryCount) => (
						<div key={boundaryCount} className="space-y-2xs">
							<p className="text-label text-foreground/70">boundaryCount={boundaryCount}</p>
							<Pagination page={10} totalPages={20} onPageChange={() => {}} boundaryCount={boundaryCount} color="primary" align="start" />
						</div>
					))}
				</div>
			</Example>

			<Example title="Modo as-link" description="Con `href`, cada página numerada + prev/next renderizan <Link> (SSR-crawleable) en vez de <button onClick>; `onPageChange` deja de ser necesario.">
				<Pagination page={3} totalPages={10} href={(p) => `/ui/pagination?page=${p}` as Route} color="primary" align="start" />
			</Example>
		</Section>
	);
}
