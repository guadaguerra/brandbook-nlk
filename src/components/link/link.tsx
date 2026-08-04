"use client";

import { cn } from "@/helpers/cn";
import { ExternalLink } from "lucide-react";
import NextLink from "next/link";
import { LinkColor, LinkSize, LinkUnderline } from "./types";
import { linkVariants } from "./variants";

export type LinkProps = React.ComponentProps<typeof NextLink> & {
	color?: LinkColor;
	size?: LinkSize;
	underline?: LinkUnderline;
	startContent?: React.ReactNode;
	endContent?: React.ReactNode;
	/** Fuerza/desactiva el indicador visual de link externo. Default: `target === "_blank"`. */
	external?: boolean;
};

export function Link({ className, size, color, underline, startContent, endContent, external, ref, target, rel, children, ...props }: LinkProps) {
	// target="_blank" gana rel="noopener noreferrer" por defecto (evita reverse-tabnabbing); el rel del consumidor gana si lo pasa (T-06-05).
	const resolvedRel = rel ?? (target === "_blank" ? "noopener noreferrer" : undefined);
	const isExternal = external ?? target === "_blank";

	return (
		<NextLink ref={ref} target={target} rel={resolvedRel} className={cn(linkVariants({ size, underline }), color && `color-${color}`, className)} {...props}>
			{startContent}
			{children}
			{endContent}
			{isExternal && <ExternalLink className="size-3" aria-hidden />}
		</NextLink>
	);
}
