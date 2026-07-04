import { cn } from "@/helpers/cn";
import { ColorUI, VariantUI } from "@/types/ui";
import { getTranslations } from "next-intl/server";
import * as React from "react";
import { BreadcrumbItem, type BreadcrumbItemProps } from "./breadcrumb-item";
import { breadcrumbVariants } from "./breadcrumb.variants";

export type BreadcrumbVariant = VariantUI | "link";

export type BreadcrumbColor = ColorUI;

export type BreadcrumbItemData = {
	label: React.ReactNode;

	href?: BreadcrumbItemProps["href"];
};

export type BreadcrumbProps = Omit<React.ComponentProps<"nav">, "color"> & {
	variant?: BreadcrumbVariant;

	color?: BreadcrumbColor;

	separator?: React.ReactNode;

	/** Ítems data-driven; alternativa a pasar <BreadcrumbItem> como children. */
	items?: BreadcrumbItemData[];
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
			<ol className={cn(breadcrumbVariants({ variant }), color && `color-${color}`)}>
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
