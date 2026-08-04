import { cva, cx } from "class-variance-authority";
import { ProgressSize } from "./types";

export const DEFAULT_SIZE: ProgressSize = "md";

// Track: riel de fondo, siempre neutro (bg-divider) — sin eje color (el color vive en el Indicator).
export const progressTrackVariants = cva("relative w-full overflow-hidden rounded-full bg-divider", {
	variants: {
		size: {
			xs: "h-1",
			sm: "h-1.5",
			md: "h-2",
			lg: "h-3",
			xl: "h-4",
		},
	},
	defaultVariants: { size: DEFAULT_SIZE },
});

// Indicator: el width lo calcula Base UI (style inline derivado del value/min/max) — nunca
// reimplementado a mano acá. En indeterminate (data-indeterminate, sin value numérico) el width
// inline queda vacío: se fuerza w-full + animate-pulse como feedback visual sin barrer con un
// keyframe custom (evita tocar globals.scss fuera del alcance de este plan).
export const progressIndicatorVariants = cva(
	cx(
		"h-full rounded-full bg-(--ui-bg) transition-[width] duration-(--duration-base) ease-standard",
		"motion-reduce:transition-none",
		"data-indeterminate:w-full data-indeterminate:animate-pulse",
	),
);
