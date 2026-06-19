import { Spinner } from "@/components/spinner";
import { cn } from "@/helpers/cn";
import { PolymorphicProps } from "@/types/global";
import * as React from "react";
import { buttonVariants, type ButtonVariants, type UiColor } from "./button.variants";

export type ButtonProps<E extends React.ElementType = "button"> = PolymorphicProps<
	E,
	ButtonVariants & {
		color?: UiColor;
		loading?: boolean;
		leadingIcon?: React.ReactNode;
		trailingIcon?: React.ReactNode;
	}
>;

export function Button<E extends React.ElementType = "button">({ as, className, variant, size, color, loading, disabled, leadingIcon, trailingIcon, iconOnly, fullWidth, ref, children, ...props }: ButtonProps<E>) {
	const Element = as || "button";

	return (
		<Element ref={ref} className={cn(buttonVariants({ variant, size, iconOnly, fullWidth }), color && `color-${color}`, className)} {...props}>
			{loading ? <Spinner className="size-[1em]" aria-hidden /> : leadingIcon}
			{children}
			{!loading && trailingIcon}
		</Element>
	);
}
