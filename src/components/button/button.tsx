import { Spinner } from "@/components/spinner";
import { cn } from "@/helpers/cn";
import { PolymorphicProps } from "@/types/global";
import * as React from "react";
import { ButtonColor, ButtonSize, ButtonVariant } from "./types";
import { buttonVariants } from "./variants";

export type ButtonProps<E extends React.ElementType = "button"> = PolymorphicProps<
	E,
	{
		variant?: ButtonVariant;

		size?: ButtonSize;

		color?: ButtonColor;

		loading?: boolean;

		loadingContent?: React.ReactNode;

		startContent?: React.ReactNode;

		endContent?: React.ReactNode;

		iconOnly?: boolean;

		fullWidth?: boolean;
	}
>;

export function Button<E extends React.ElementType = "button">({
	as,
	className,
	variant,
	size,
	color,
	loading,
	startContent,
	endContent,
	loadingContent,
	iconOnly,
	fullWidth,
	ref,
	children,
	...props
}: ButtonProps<E>) {
	const Element = as || "button";

	return (
		<Element ref={ref} className={cn(buttonVariants({ variant, size, iconOnly, fullWidth }), color && `color-${color}`, className)} {...props}>
			{loading ? loadingContent && typeof loadingContent === "string" ? null : <Spinner className="size-[1em]" aria-hidden /> : startContent}
			{typeof loadingContent === "string" && loading ? loadingContent : children}
			{!loading && endContent}
		</Element>
	);
}
