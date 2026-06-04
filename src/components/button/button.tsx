"use client";

import { Spinner } from "@/components/spinner";
import { cn } from "@/components/_lib/cn";
import { buttonVariants, type ButtonVariants, type UiColor } from "./button.variants";

export type ButtonProps = React.ComponentProps<"button"> &
	ButtonVariants & {
		color?: UiColor;
		loading?: boolean;
		leadingIcon?: React.ReactNode;
		trailingIcon?: React.ReactNode;
	};

// Button: reference mold for the phase. Every later interactive primitive copies this shape.
// D-20: ComponentProps extension, ref-as-prop, ...props spread, cn() merge.
// D-22: loading = Spinner leading beside label (no layout shift), aria-busy, real disabled.
// D-09: color maps to .color-{name} class that re-points --ui-* CSS vars.
export function Button({ className, variant, size, color, loading, disabled, leadingIcon, trailingIcon, ref, children, ...props }: ButtonProps) {
	return (
		<button
			ref={ref}
			aria-busy={loading}
			disabled={disabled || loading}
			className={cn(buttonVariants({ variant, size }), color && `color-${color}`, className)}
			{...props}
		>
			{/* Leading slot: spinner replaces leadingIcon while loading; label stays rendered (no layout shift). */}
			{loading ? <Spinner className="size-[1em]" aria-hidden /> : leadingIcon}
			<span>{children}</span>
			{/* Trailing icon hidden while loading so spinner+label+trailing don't stack awkwardly. */}
			{!loading && trailingIcon}
		</button>
	);
}
