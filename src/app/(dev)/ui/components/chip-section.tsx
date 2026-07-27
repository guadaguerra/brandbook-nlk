"use client";
import { Chip, ChipColor, ChipSize, ChipVariant } from "@/components/chip";
import { useState } from "react";
import { Example, Section } from "./common";

const CHIP_VARIANTS: ChipVariant[] = ["solid", "soft", "glass", "outline", "dot"];
const CHIP_COLORS: ChipColor[] = ["primary", "secondary", "success", "warning", "danger"];
const CHIP_SIZES: ChipSize[] = ["xs", "sm", "md", "lg", "xl"];

const INITIAL_TAGS = ["React", "TypeScript", "Tailwind", "Zustand"];

export type ChipSectionProps = {};

export function ChipSection({}: ChipSectionProps) {
	const [tags, setTags] = useState(INITIAL_TAGS);
	const [selected, setSelected] = useState<string | null>(null);

	function removeTag(tag: string) {
		setTags((current) => current.filter((entry) => entry !== tag));
	}

	return (
		<Section title="Chip">
			<Example title="Variantes × colores" description="Cada fila es una variante (solid / soft / glass / outline / dot) cruzada por los colores semánticos.">
				<div className="flex flex-col gap-md">
					{CHIP_VARIANTS.map((variant) => (
						<div key={variant} className="flex flex-wrap items-center gap-sm">
							<span className="w-16 text-label text-foreground/60 capitalize">{variant}</span>
							{CHIP_COLORS.map((color) => (
								<Chip key={`${variant}-${color}`} variant={variant} color={color}>
									{color}
								</Chip>
							))}
						</div>
					))}
				</div>
			</Example>

			<Example title="Tamaños" description="Escala size xs · sm · md · lg · xl -- cada size tiene una altura real.">
				<div className="flex flex-wrap items-center gap-sm">
					{CHIP_SIZES.map((size) => (
						<Chip key={size} variant="soft" color="primary" size={size}>
							{size}
						</Chip>
					))}
				</div>
			</Example>

			<Example title="Removable" description="Botón X con hit-area invisible ≥44px (D-11) sin agrandar el ícono. Click para remover de la lista.">
				<div className="flex flex-wrap items-center gap-sm">
					{tags.length === 0 && <span className="text-label text-foreground/60">Sin tags -- todos removidos.</span>}
					{tags.map((tag) => (
						<Chip key={tag} variant="soft" color="secondary" removable closeLabel="Quitar" onClose={() => removeTag(tag)}>
							{tag}
						</Chip>
					))}
				</div>
			</Example>

			<Example
				title="Interactiva"
				description='Chip clickeable via as="button" (focus ring + cursor pointer + teclado nativo). Tab para ver el ring; click o Enter/Space togglea la selección.'
			>
				<div className="flex flex-wrap items-center gap-sm">
					{["Todos", "Activos", "Archivados"].map((filter) => (
						<Chip
							key={filter}
							as="button"
							type="button"
							variant={selected === filter ? "solid" : "outline"}
							color="primary"
							onClick={() => setSelected((current) => (current === filter ? null : filter))}
						>
							{filter}
						</Chip>
					))}
				</div>
			</Example>
		</Section>
	);
}
