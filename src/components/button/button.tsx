import { Spinner } from "@/components/spinner";
import { cn } from "@/helpers/cn";
import { PolymorphicProps } from "@/types/global";
import { ColorUI, SizeUI, VariantUI } from "@/types/ui";
import * as React from "react";
import { buttonVariants } from "./button.variants";

export type ButtonColor = ColorUI;

// `text` es un variant propio del Button (ghost/text button), igual que Badge extiende con `dot`.
export type ButtonVariant = VariantUI | "text";

export type ButtonSize = SizeUI;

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
	disabled,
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
