"use client";
import { cn } from "@/helpers/cn";
import { PolymorphicProps } from "@/types/global";
import { AlertDialog as BaseAlertDialog } from "@base-ui/react/alert-dialog";
import * as React from "react";

// AlertDialog root — passthrough de Base UI. A diferencia de Dialog, AlertDialogRoot es SIEMPRE
// modal y bloquea el dismiss por click-outside/ESC (D-14) — Base UI ya lo resuelve internamente
// (AlertDialogRootProps ni siquiera expone `modal`/`disablePointerDismissal`), no hace falta
// reimplementar esa lógica a mano.
export function AlertDialog(props: React.ComponentProps<typeof BaseAlertDialog.Root>) {
	return <BaseAlertDialog.Root {...props} />;
}

export type AlertDialogTriggerProps<E extends React.ElementType = "button"> = PolymorphicProps<
	E,
	Pick<React.ComponentProps<typeof BaseAlertDialog.Trigger>, "disabled" | "nativeButton">
>;

// AlertDialogTrigger NUNCA expone el prop `render` de Base UI en su API pública -- solo `as`,
// traducido acá al `render` interno (mismo patrón que DropdownItem).
export function AlertDialogTrigger<E extends React.ElementType = "button">({ as, className, ref, children, ...props }: AlertDialogTriggerProps<E>) {
	const Element = as as React.ElementType | undefined;
	// Sin `as`: mergea el trigger sobre el elemento hijo cuando es un único elemento (evita anidar
	// <button> en <button>); texto/fragments plano cae al <button> propio de Base UI. Mismo patrón que
	// DialogTrigger/SheetTrigger/PopoverTrigger — el typeof reemplaza a React.isValidElement porque este
	// último misfirea con children memoizados bajo el React Compiler.
	const isElementChild = !Element && typeof children === "object" && children !== null && !Array.isArray(children);
	const childProp = isElementChild ? { render: children as React.ReactElement } : { children };
	return (
		<BaseAlertDialog.Trigger
			ref={ref as React.ComponentProps<typeof BaseAlertDialog.Trigger>["ref"]}
			render={Element ? React.createElement(Element) : undefined}
			className={cn(className)}
			{...props}
			{...childProp}
		/>
	);
}

export function AlertDialogTitle({ className, ...props }: React.ComponentProps<typeof BaseAlertDialog.Title>) {
	return <BaseAlertDialog.Title className={cn("text-heading font-semibold leading-tight", className)} {...props} />;
}

export function AlertDialogDescription({ className, ...props }: React.ComponentProps<typeof BaseAlertDialog.Description>) {
	return <BaseAlertDialog.Description className={cn("text-label text-foreground/70 leading-relaxed", className)} {...props} />;
}
