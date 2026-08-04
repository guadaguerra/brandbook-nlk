import { cn } from "@/helpers/cn";

// Skeleton: shimmer loading placeholder (D-21: Server Component, D-05: reduced-motion).
// D-20: ComponentProps extension, ref-as-prop, ...props spread, cn() merge.
// No "use client" — purely presentational.

export type SkeletonProps = React.ComponentProps<"div"> & {
	/** Forma del placeholder. `text` simula una línea de texto, `circle` un avatar, `rect` (default) el bloque libre actual. */
	preset?: "text" | "circle" | "rect";

	/** Cantidad de copias apiladas (ej. líneas de texto). Default 1. */
	count?: number;
};

const PRESET_CLASSES: Record<NonNullable<SkeletonProps["preset"]>, string> = {
	text: "h-4 rounded-sm w-full",
	circle: "rounded-full aspect-square",
	rect: "rounded-md",
};

export function Skeleton({ className, preset = "rect", count = 1, ref, ...props }: SkeletonProps) {
	if (count > 1) {
		return (
			<div ref={ref} className="flex flex-col gap-xs">
				{Array.from({ length: count }, (_, index) => (
					<div key={index} aria-hidden className={cn("bg-(--color-skeleton) animate-pulse motion-reduce:animate-none", PRESET_CLASSES[preset], className)} {...props} />
				))}
			</div>
		);
	}

	return <div ref={ref} aria-hidden className={cn("bg-(--color-skeleton) animate-pulse motion-reduce:animate-none", PRESET_CLASSES[preset], className)} {...props} />;
}
