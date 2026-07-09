"use client";
import { Pagination, PaginationAlign, PaginationColor, PaginationSize, PaginationVariant } from "@/components/pagination";
import { useState } from "react";
import { Section, ThemePair } from "./common";

const VARIANTS: PaginationVariant[] = ["solid", "outline", "soft", "glass"];
const COLORS: PaginationColor[] = ["neutral", "primary", "secondary", "accent", "success", "warning", "danger", "info"];
const SIZES: PaginationSize[] = ["xs", "sm", "md", "lg", "xl"];
const ALIGNS: PaginationAlign[] = ["start", "center", "end"];

export function PaginationSection() {
	const [page, setPage] = useState(3);

	return (
		<Section title="Pagination — variant × color × size × align, responsive-collapse">
			<ThemePair>
				<div className="space-y-lg">
					{/* Interactivo */}
					<div className="space-y-sm">
						<p className="text-label font-medium text-muted-foreground">Interactive — current page {page} / 10</p>
						<Pagination page={page} totalPages={10} onPageChange={setPage} />
					</div>

					{/* Variant axis (página activa = 3) */}
					<div className="space-y-sm">
						<p className="text-label font-medium text-muted-foreground">Variant (active page)</p>
						{VARIANTS.map((variant) => (
							<div key={variant} className="space-y-2xs">
								<p className="text-label text-foreground/70 capitalize">{variant}</p>
								<Pagination page={3} totalPages={10} onPageChange={() => {}} variant={variant} color="primary" align="start" />
							</div>
						))}
					</div>

					{/* Color axis (solid) */}
					<div className="space-y-sm">
						<p className="text-label font-medium text-muted-foreground">Color</p>
						{COLORS.map((color) => (
							<div key={color} className="space-y-2xs">
								<p className="text-label text-foreground/70 capitalize">{color}</p>
								<Pagination page={3} totalPages={10} onPageChange={() => {}} color={color} align="start" />
							</div>
						))}
					</div>

					{/* Size axis */}
					<div className="space-y-sm">
						<p className="text-label font-medium text-muted-foreground">Size</p>
						{SIZES.map((size) => (
							<div key={size} className="space-y-2xs">
								<p className="text-label text-foreground/70">{size}</p>
								<Pagination page={3} totalPages={10} onPageChange={() => {}} size={size} color="primary" align="start" />
							</div>
						))}
					</div>

					{/* Align axis (contenedor full-width) */}
					<div className="space-y-sm">
						<p className="text-label font-medium text-muted-foreground">Align (dentro de w-full)</p>
						{ALIGNS.map((align) => (
							<div key={align} className="space-y-2xs">
								<p className="text-label text-foreground/70">{align}</p>
								<Pagination page={3} totalPages={10} onPageChange={() => {}} color="primary" align={align} />
							</div>
						))}
					</div>

					{/* Responsive — colapsa a "page / totalPages" bajo el breakpoint sm */}
					<div className="space-y-sm">
						<p className="text-label font-medium text-muted-foreground">Responsive — achicá el viewport (&lt;640px) para ver el modo compacto</p>
						<Pagination page={7} totalPages={24} onPageChange={() => {}} color="primary" siblingCount={2} />
					</div>
				</div>
			</ThemePair>
		</Section>
	);
}
