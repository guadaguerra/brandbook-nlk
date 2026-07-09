"use client";

import { cn } from "@/helpers/cn";
import NextLink from "next/link";
import { LinkColor, LinkSize } from "./types";
import { linkVariants } from "./variants";

export type LinkProps = React.ComponentProps<typeof NextLink> & {
	color?: LinkColor;
	size?: LinkSize;
};

export function Link({ className, size, color, ref, target, rel, ...props }: LinkProps) {
	// target="_blank" gana rel="noopener noreferrer" por defecto (evita reverse-tabnabbing); el rel del consumidor gana si lo pasa (T-06-05).
	const resolvedRel = rel ?? (target === "_blank" ? "noopener noreferrer" : undefined);
	return <NextLink ref={ref} target={target} rel={resolvedRel} className={cn(linkVariants({ size }), color && `color-${color}`, className)} {...props} />;
}
