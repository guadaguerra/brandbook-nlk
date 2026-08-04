"use client";
import { cn } from "@/helpers/cn";
import { Progress as BaseProgress } from "@base-ui/react/progress";
import { ProgressColor, ProgressSize } from "./types";
import { progressIndicatorVariants, progressTrackVariants } from "./variants";

export type ProgressProps = React.ComponentProps<typeof BaseProgress.Root> & {
	color?: ProgressColor;

	size?: ProgressSize;

	children?: React.ReactNode;
};

// Progress envuelve Root+Track+Indicator (barra horizontal). Root ya expone los atributos ARIA
// de rango (value now/min/max) automáticamente (ProgressRoot.js) — nunca replicados a mano acá.
// `children` (ej. ProgressLabel) se renderea antes del riel, layout típico label-arriba/barra-abajo.
export function Progress({ className, color, size, children, ...props }: ProgressProps) {
	return (
		<BaseProgress.Root className={cn("flex w-full flex-col gap-2xs", color && `color-${color}`, className)} {...props}>
			{children}
			<BaseProgress.Track className={progressTrackVariants({ size })}>
				<BaseProgress.Indicator className={progressIndicatorVariants()} />
			</BaseProgress.Track>
		</BaseProgress.Root>
	);
}

export function ProgressLabel({ className, ...props }: React.ComponentProps<typeof BaseProgress.Label>) {
	return <BaseProgress.Label className={cn("text-label text-foreground/70", className)} {...props} />;
}
