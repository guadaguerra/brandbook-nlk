import { cn } from "@/helpers/cn";
import { ColorUI, VariantUI } from "@/types/ui";
import NextLink from "next/link";
import { breadcrumbItemVariants } from "./breadcrumb.variants";

// BreadcrumbItem: hereda variant/color del contenedor <Breadcrumb> (inyectados via cloneElement).
// D-21 Server Component (NextLink se renderiza desde server sin "use client").
// D-20: ComponentProps extension, ref-as-prop, ...props spread, cn() merge.
//
// Tres estados, derivados de las props:
//   - página actual (último ítem `isLast`, o `current`): <span aria-current="page">, deshabilitado.
//   - navegable (no es página + tiene `href`): <NextLink> con el look del color/variant.
//   - sin destino (no es página + sin `href`): texto plano no interactivo.

export type BreadcrumbItemProps = Omit<React.ComponentProps<"li">, "color"> & {
	variant?: VariantUI;

	color?: ColorUI;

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
				<span aria-current="page" className="font-medium text-foreground select-none">
					{children}
				</span>
			) : canNavigate ? (
				<NextLink href={href} className={cn(breadcrumbItemVariants({ variant }), color && `color-${color}`)}>
					{children}
				</NextLink>
			) : (
				<span className="text-muted-foreground select-none">{children}</span>
			)}
		</li>
	);
}
