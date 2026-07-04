import { cn } from "@/helpers/cn";
import NextLink from "next/link";
import { BreadcrumbColor, BreadcrumbVariant } from "./breadcrumb";
import { breadcrumbItemVariants } from "./breadcrumb.variants";

export type BreadcrumbItemProps = Omit<React.ComponentProps<"li">, "color"> & {
	variant?: BreadcrumbVariant;

	color?: BreadcrumbColor;

	href?: React.ComponentProps<typeof NextLink>["href"];

	/** Fuerza el estado "página actual" (deshabilitado), independientemente de la posición. */
	current?: boolean;

	/** Inyectado por <Breadcrumb>: marca el último ítem de la lista. */
	isLast?: boolean;
};

export function BreadcrumbItem({ className, variant, color, href, current, isLast, children, ref, ...props }: BreadcrumbItemProps) {
	const isPage = Boolean(isLast || current);
	const canNavigate = !isPage && href != null;

	return (
		<li ref={ref} className={cn("inline-flex items-center", className)} {...props}>
			{isPage ? (
				<span aria-current="page" className={cn(breadcrumbItemVariants({ variant }), "select-none font-medium")}>
					{children}
				</span>
			) : canNavigate ? (
				<NextLink href={href} className={cn(breadcrumbItemVariants({ variant }), color && `color-${color}`)}>
					{children}
				</NextLink>
			) : (
				<span className={cn(breadcrumbItemVariants({ variant }), "pointer-events-none select-none text-muted")}>{children}</span>
			)}
		</li>
	);
}
