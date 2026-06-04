"use client";

import NextLink from "next/link";
import { cn } from "@/components/_lib/cn";
import { buttonVariants, type ButtonVariants, type UiColor } from "@/components/button/button.variants";

// LinkProps inherits href typing from ComponentProps<typeof NextLink> — NEVER redeclare href as string.
// When typedRoutes: true is set in next.config.ts, href gets full Route literal union validation.
// Pitfall 6 in RESEARCH: redeclaring href as string drops typed-routes safety (D-26).
export type LinkProps = React.ComponentProps<typeof NextLink> & ButtonVariants & { color?: UiColor };

// Link: same visual mold as Button (shares buttonVariants) but wraps next/link for navigation.
// Kept as a SEPARATE component from Button (D-19 — no polymorphism via render-prop here).
// D-20: ComponentProps extension, ref-as-prop, ...props spread, cn() merge.
// T-06-05: when target="_blank" is used, rel="noopener noreferrer" should be set by the consumer.
//          This component spreads ...props so the consumer can set rel; it does not strip it.
export function Link({ className, variant, size, color, ref, ...props }: LinkProps) {
	return (
		<NextLink
			ref={ref}
			className={cn(buttonVariants({ variant, size }), color && `color-${color}`, className)}
			{...props}
		/>
	);
}
