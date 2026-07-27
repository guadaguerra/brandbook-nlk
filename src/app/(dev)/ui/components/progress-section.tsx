"use client";
import { Progress, ProgressLabel, type ProgressColor, type ProgressSize } from "@/components/progress";
import { Example, Section } from "./common";

const COLORS: ProgressColor[] = ["default", "primary", "secondary", "accent", "success", "warning", "danger", "info"];

const SIZES: ProgressSize[] = ["xs", "sm", "md", "lg", "xl"];

export function ProgressSection() {
	return (
		<Section title="Progress">
			<Example title="Colores" description="El color re-apunta --ui-bg en el Indicator (riel siempre neutro bg-divider). value=62 fijo para comparar barras.">
				<div className="flex max-w-[24rem] flex-col gap-md">
					{COLORS.map((color) => (
						<div key={color} className="flex flex-col gap-2xs">
							<span className="text-label text-xs text-foreground/60 capitalize">{color}</span>
							<Progress value={62} color={color} />
						</div>
					))}
				</div>
			</Example>

			<Example title="Tamaños" description="Altura del riel: xs (h-1) · sm (h-1.5) · md (h-2) · lg (h-3) · xl (h-4) — SizeUI cerrado en 5.">
				<div className="flex max-w-[24rem] flex-col gap-md">
					{SIZES.map((size) => (
						<div key={size} className="flex flex-col gap-2xs">
							<span className="text-label text-xs text-foreground/60 capitalize">{size}</span>
							<Progress value={45} color="primary" size={size} />
						</div>
					))}
				</div>
			</Example>

			<Example title="Determinate vs indeterminate" description="El status lo deriva Base UI del prop value: number → progressing/complete, null → indeterminate (barra animada con animate-pulse, sin keyframe custom).">
				<div className="flex max-w-[24rem] flex-col gap-md">
					<div className="flex flex-col gap-2xs">
						<span className="text-label text-xs text-foreground/60">Determinate (80%)</span>
						<Progress value={80} color="success" />
					</div>
					<div className="flex flex-col gap-2xs">
						<span className="text-label text-xs text-foreground/60">Indeterminate</span>
						<Progress value={null} color="secondary" />
					</div>
				</div>
			</Example>

			<Example title="Con label" description="ProgressLabel se renderea antes del riel y queda referenciado por Root vía aria-labelledby (rol presentation).">
				<div className="max-w-[24rem]">
					<Progress value={33} color="accent">
						<ProgressLabel>Subiendo archivo…</ProgressLabel>
					</Progress>
				</div>
			</Example>
		</Section>
	);
}
