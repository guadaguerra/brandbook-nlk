import { cn } from "@/helpers/cn";
import { ColorUI, VariantUI } from "@/types/ui";
import { getTranslations } from "next-intl/server";
import * as React from "react";
import { BreadcrumbItem, type BreadcrumbItemProps } from "./breadcrumb-item";

// Breadcrumb: contenedor del rastro de navegación (D-21 Server Component, aria landmark).
// Acepta los ítems por `items` (data-driven) o por `children` (<BreadcrumbItem>).
// Propaga variant/color a cada ítem (el ítem puede override) e inyecta `isLast` en el último,
// que queda deshabilitado como página actual. Los separadores los renderiza el contenedor.

export type BreadcrumbItemData = {
	label: React.ReactNode;

	href?: BreadcrumbItemProps["href"];
};

export type BreadcrumbProps = Omit<React.ComponentProps<"nav">, "color"> & {
	variant?: VariantUI;

	color?: ColorUI;

	/** Ítems data-driven; alternativa a pasar <BreadcrumbItem> como children. */
	items?: BreadcrumbItemData[];

	/** Separador entre ítems. Default "/". */
	separator?: React.ReactNode;
};

export async function Breadcrumb({ className, variant, color, items, separator = "/", children, ref, ...props }: BreadcrumbProps) {
	const t = await getTranslations("ui.breadcrumb");

	// Normaliza la fuente: data-driven (`items`) o declarativa (`children`).
	const source = items
		? items.map((item, i) => (
				<BreadcrumbItem key={i} href={item.href}>
					{item.label}
				</BreadcrumbItem>
			))
		: React.Children.toArray(children).filter(React.isValidElement);

	const last = source.length - 1;

	return (
		<nav ref={ref} aria-label={t("label")} className={cn("flex", className)} {...props}>
			<ol className="flex flex-wrap items-center gap-2xs text-label">
				{source.map((child, i) => {
					const item = child as React.ReactElement<BreadcrumbItemProps>;

					return (
						<React.Fragment key={i}>
							{React.cloneElement(item, {
								variant: item.props.variant ?? variant,
								color: item.props.color ?? color,
								isLast: i === last,
							})}
							{i < last && (
								<li role="presentation" aria-hidden className="text-muted-foreground select-none">
									{separator}
								</li>
							)}
						</React.Fragment>
					);
				})}
			</ol>
		</nav>
	);
}
