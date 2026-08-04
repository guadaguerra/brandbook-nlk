import { cn } from "@/helpers/cn";
import { PolymorphicProps } from "@/types/global";
import * as React from "react";
import { CardPadding, CardVariant } from "./types";
import { cardVariants } from "./variants";

export type CardProps<E extends React.ElementType = "div"> = PolymorphicProps<
	E,
	{
		variant?: CardVariant;

		padding?: CardPadding;
	}
>;

export function Card<E extends React.ElementType = "div">({ as, className, variant, padding, ref, ...props }: CardProps<E>) {
	const Element = as || "div";
	const isInteractive = Boolean(as) && as !== "div";

	return <Element ref={ref} data-interactive={isInteractive || undefined} className={cn(cardVariants({ variant, padding }), className)} {...props} />;
}
