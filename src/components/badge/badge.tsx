import { cn } from "@/helpers/cn";
import { BadgeColor, BadgeSize, BadgeVariant } from "./types";
import { badgeVariants } from "./variants";

export type BadgeProps = Omit<React.ComponentProps<"span">, "color"> & {
	color?: BadgeColor;

	size?: BadgeSize;

	variant?: BadgeVariant;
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
