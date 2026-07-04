"use client";

import { cn } from "@/helpers/cn";
import NextLink from "next/link";
import { LinkColor, LinkSize } from "./types";
import { linkVariants } from "./variants";

export type LinkProps = React.ComponentProps<typeof NextLink> & {
	color?: LinkColor;
	size?: LinkSize;
};

export function Link({ className, size, color, ref, ...props }: LinkProps) {
	return <NextLink ref={ref} className={cn(linkVariants({ size }), color && `color-${color}`, className)} {...props} />;
}
