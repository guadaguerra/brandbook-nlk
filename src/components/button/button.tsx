"use client";

import * as React from "react";
import { useRender } from "@base-ui/react/use-render";
import { Spinner } from "@/components/spinner";
import { cn } from "@/components/_lib/cn";
import { buttonVariants, type ButtonVariants, type UiColor } from "./button.variants";

export type ButtonProps = React.ComponentProps<"button"> &
	ButtonVariants & {
		color?: UiColor;
		loading?: boolean;
		leadingIcon?: React.ReactNode;
		trailingIcon?: React.ReactNode;
		// Polymorphism: pass an element (e.g. <NextLink href="/x" />) to render the button styling
		// onto it — the button becomes an <a>/NextLink. When absent it renders a native <button>.
		render?: React.ReactElement;
	};

// Button: reference mold for the phase. Every later interactive primitive copies this shape.
// D-20: ComponentProps extension, ref-as-prop, ...props spread, cn() merge.
// D-22: loading = Spinner leading beside label (no layout shift), aria-busy, real disabled.
// D-09: color maps to .color-{name} class that re-points --ui-* CSS vars.
// D-19→polimorfismo: render-prop (useRender) habilitado por decisión del dueño; reemplaza el Link-como-botón separado.
// iconOnly: cuando true el botón es cuadrado; el consumidor DEBE proveer aria-label (el icono no tiene texto).
export function Button({
	className,
	variant,
	size,
	color,
	loading,
	disabled,
	leadingIcon,
	trailingIcon,
	iconOnly,
	fullWidth,
	render,
	ref,
	children,
	...props
}: ButtonProps) {
	return useRender({
		render,
		defaultTagName: "button",
		ref,
		props: {
			"aria-busy": loading,
			// disabled solo aplica a <button>; un <a> no lo acepta — se omite cuando hay render.
			disabled: render ? undefined : disabled || loading,
			className: cn(buttonVariants({ variant, size, iconOnly, fullWidth }), color && `color-${color}`, className),
			children: (
				<>
					{/* Leading slot: spinner replaces leadingIcon while loading; label stays rendered (no layout shift). */}
					{loading ? <Spinner className="size-[1em]" aria-hidden /> : leadingIcon}
					{iconOnly ? children : <span>{children}</span>}
					{/* Trailing icon hidden while loading so spinner+label+trailing don't stack awkwardly. */}
					{!loading && trailingIcon}
				</>
			),
			...props,
		},
	});
}
