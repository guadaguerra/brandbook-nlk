import { cn } from "@/helpers/cn";
import { PolymorphicProps } from "@/types/global";
import NextLink from "next/link";
import * as React from "react";
import { BreadcrumbColor, BreadcrumbVariant } from "./types";
import { breadcrumbItemVariants } from "./variants";

export type BreadcrumbItemProps<E extends React.ElementType = typeof NextLink> = PolymorphicProps<
	E,
	{
		variant?: BreadcrumbVariant;

		color?: BreadcrumbColor;

		href?: React.ComponentProps<typeof NextLink>["href"];

		/** Fuerza el estado "página actual" (deshabilitado), independientemente de la posición. */
		current?: boolean;

		/** Inyectado por <Breadcrumb>: marca el último ítem de la lista. */
		isLast?: boolean;
	}
>;

export function BreadcrumbItem<E extends React.ElementType = typeof NextLink>({ as, className, variant, color, href, current, isLast, children, ref, ...props }: BreadcrumbItemProps<E>) {
	const isPage = Boolean(isLast || current);
	const canNavigate = !isPage && href != null;
	const Element = as || NextLink;

	return (
		<li className={cn("inline-flex items-center", className)}>
			{isPage ? (
				<span aria-current="page" className={cn(breadcrumbItemVariants({ variant }), "select-none font-medium")}>
					{children}
				</span>
			) : canNavigate ? (
				<Element ref={ref} href={href} className={cn(breadcrumbItemVariants({ variant }), color && `color-${color}`)} {...props}>
					{children}
				</Element>
			) : (
				<span className={cn(breadcrumbItemVariants({ variant }), "pointer-events-none select-none text-muted")}>{children}</span>
			)}
		</li>
	);
}
