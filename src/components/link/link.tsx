"use client";

import NextLink from "next/link";
import { cn } from "@/components/_lib/cn";
import { type UiColor } from "@/components/button/button.variants";
import { linkVariants, type LinkVariants } from "./link.variants";

// LinkProps inherits href typing from ComponentProps<typeof NextLink> — NEVER redeclare href as string.
// When typedRoutes: true is set in next.config.ts, href gets full Route literal union validation.
// Pitfall 6 in RESEARCH: redeclaring href as string drops typed-routes safety (D-26).
export type LinkProps = React.ComponentProps<typeof NextLink> & LinkVariants & { color?: UiColor };

// Link: anchor de texto (underline) con color/size propios; wrappea next/link para navegación.
// Botón-como-link se hace con <Button render={<NextLink/>} /> — Link es para texto-anchor.
// D-20: ComponentProps extension, ref-as-prop, ...props spread, cn() merge.
// T-06-05: when target="_blank" is used, rel="noopener noreferrer" should be set by the consumer.
//          This component spreads ...props so the consumer can set rel; it does not strip it.
export function Link({ className, size, color, ref, ...props }: LinkProps) {
	return (
		<NextLink
			ref={ref}
			className={cn(linkVariants({ size }), color && `color-${color}`, className)}
			{...props}
		/>
	);
}
