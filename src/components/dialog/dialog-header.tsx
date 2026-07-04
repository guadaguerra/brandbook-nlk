"use client";
import { cn } from "@/helpers/cn";
import { Dialog } from "@base-ui/react/dialog";
import * as React from "react";

export interface DialogHeaderProps extends Omit<React.ComponentProps<"header">, "title"> {
	title?: React.ReactNode;
	description?: React.ReactNode;
}

// DialogHeader absorbe Title + Description (wiring aria-labelledby/describedby de Base UI).
// pr-2xl reserva espacio para el botón X de DialogContent. children permite composición libre.
export function DialogHeader({ className, title, description, children, ...props }: DialogHeaderProps) {
	return (
		<header className={cn("flex flex-col gap-xs p-lg pr-2xl", className)} {...props}>
			{title && <Dialog.Title className="text-heading font-semibold leading-tight">{title}</Dialog.Title>}
			{description && <Dialog.Description className="text-label text-foreground/70 leading-relaxed">{description}</Dialog.Description>}
			{children}
		</header>
	);
}
