import { cn } from "@/components/_lib/cn";
import { type UiColor } from "@/components/button/button.variants";
import { badgeVariants, type BadgeVariants } from "./badge.variants";

// Badge: color axis Server Component (D-21, D-09).
// D-20: ComponentProps extension, ref-as-prop, ...props spread, cn() merge.
// No "use client" — purely presentational.

export type BadgeProps = React.ComponentProps<"span"> & BadgeVariants & { color?: UiColor };

export function Badge({ className, variant, size, color, ref, ...props }: BadgeProps) {
	return (
		<span
			ref={ref}
			className={cn(badgeVariants({ variant, size }), color && `color-${color}`, className)}
			{...props}
		/>
	);
}
