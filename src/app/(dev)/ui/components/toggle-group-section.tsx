"use client";
import { Toggle, ToggleGroup, type ToggleColor, type ToggleGroupVariant, type ToggleSize } from "@/components/toggle-group";
import { AlignCenter, AlignLeft, AlignRight, Bold, Italic, Underline } from "lucide-react";
import { useState } from "react";
import { Example, Section } from "./common";

const VARIANTS: ToggleGroupVariant[] = ["solid", "soft", "outline", "glass"];

const COLORS: ToggleColor[] = ["default", "primary", "secondary", "accent", "success", "warning", "danger", "info"];

const SIZES: ToggleSize[] = ["xs", "sm", "md", "lg", "xl"];

function AlignmentGroup({ variant, color, size }: { variant?: ToggleGroupVariant; color?: ToggleColor; size?: ToggleSize }) {
	const [value, setValue] = useState<string[]>(["left"]);

	return (
		<ToggleGroup variant={variant} color={color} size={size} value={value} onValueChange={setValue} aria-label="Alineación de texto">
			<Toggle value="left" aria-label="Alinear a la izquierda">
				<AlignLeft className="size-4" aria-hidden />
			</Toggle>
			<Toggle value="center" aria-label="Centrar">
				<AlignCenter className="size-4" aria-hidden />
			</Toggle>
			<Toggle value="right" aria-label="Alinear a la derecha">
				<AlignRight className="size-4" aria-hidden />
			</Toggle>
		</ToggleGroup>
	);
}

function FormattingGroup({ variant, color, size }: { variant?: ToggleGroupVariant; color?: ToggleColor; size?: ToggleSize }) {
	const [value, setValue] = useState<string[]>(["bold"]);

	return (
		<ToggleGroup variant={variant} color={color} size={size} multiple value={value} onValueChange={setValue} aria-label="Formato de texto">
			<Toggle value="bold" aria-label="Negrita">
				<Bold className="size-4" aria-hidden />
			</Toggle>
			<Toggle value="italic" aria-label="Cursiva">
				<Italic className="size-4" aria-hidden />
			</Toggle>
			<Toggle value="underline" aria-label="Subrayado">
				<Underline className="size-4" aria-hidden />
			</Toggle>
		</ToggleGroup>
	);
}

export function ToggleGroupSection() {
	return (
		<Section title="ToggleGroup">
			<Example title="Selección exclusiva (single)" description="multiple=false (default, D-14) — sólo un ítem presionado a la vez, roving tabindex vía Base UI (probá las flechas del teclado).">
				<AlignmentGroup />
			</Example>

			<Example title="Selección múltiple (multiple)" description="multiple — varios ítems pueden quedar presionados simultáneamente.">
				<FormattingGroup />
			</Example>

			<Example title="Variantes" description="Superficie del grupo + estado presionado por ítem: solid · soft · outline · glass.">
				<div className="flex flex-col gap-md">
					{VARIANTS.map((variant) => (
						<div key={variant} className="flex flex-col gap-sm">
							<span className="text-label text-xs capitalize">{variant}:</span>
							<AlignmentGroup variant={variant} />
						</div>
					))}
				</div>
			</Example>

			<Example title="Colores" description="El color tiñe --ui-bg/fg del ítem presionado (D-09), heredado por contexto desde el ToggleGroup.">
				<div className="flex flex-col gap-md">
					{COLORS.map((color) => (
						<div key={color} className="flex flex-col gap-sm">
							<span className="text-label text-xs capitalize">{color}:</span>
							<AlignmentGroup color={color} />
						</div>
					))}
				</div>
			</Example>

			<Example title="Tamaños" description="Alturas ancladas a Button/Pagination: xs · sm · md · lg · xl. Hit-area ≥44×44px en todos vía after:-inset (D-11).">
				<div className="flex flex-col gap-md">
					{SIZES.map((size) => (
						<div key={size} className="flex flex-col gap-sm">
							<span className="text-label text-xs capitalize">{size}:</span>
							<AlignmentGroup size={size} />
						</div>
					))}
				</div>
			</Example>
		</Section>
	);
}
