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
	const isDisabled = Boolean(disabled) || Boolean(loading);

	return (
		<Element
			ref={ref}
			className={cn(buttonVariants({ variant, size, iconOnly, fullWidth }), color && `color-${color}`, className)}
			disabled={isDisabled}
			aria-busy={loading || undefined}
			{...props}
		>
			{loading ? (
				<>
					<Spinner className="size-[1em]" aria-hidden />
					{loadingContent ?? children}
				</>
			) : (
				<>
					{startContent}
					{children}
					{endContent}
				</>
			)}
		</Element>
	);
}
