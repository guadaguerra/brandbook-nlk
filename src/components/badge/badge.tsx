import { cn } from "@/helpers/cn";
import { ColorUI, SizeUI, VariantUI } from "@/types/ui";
import { badgeVariants } from "./badge.variants";

// Badge: color axis Server Component (D-21, D-09).
// D-20: ComponentProps extension, ref-as-prop, ...props spread, cn() merge.
// No "use client" — purely presentational.

export type BadgeColor = ColorUI;

export type BadgeVariants = VariantUI | "dot";

export type BadgeSize = SizeUI;

export type BadgeProps = Omit<React.ComponentProps<"span">, "color"> & {
	color?: BadgeColor;

	size?: BadgeSize;

	variant?: BadgeVariants;
};

export function Badge({ className, variant, size, color, ref, children, ...props }: BadgeProps) {
	return (
		<span ref={ref} className={cn(badgeVariants({ variant, size }), color && `color-${color}`, className)} {...props}>
			{/* dot = indicador de estado: punto pequeño antes del label (gap-2xs viene de la base). */}
			{variant === "dot" && <span aria-hidden className="size-1.5 rounded-full bg-(--ui-bg)" />}
			{children}
		</span>
	);
}
