"use client";
import { cn } from "@/helpers/cn";
import { Drawer } from "@base-ui/react/drawer";
import * as React from "react";

export interface SheetHeaderProps extends Omit<React.ComponentProps<"header">, "title"> {
	title?: React.ReactNode;
	description?: React.ReactNode;
}

// SheetHeader absorbe Title + Description (wiring aria-labelledby/describedby de Base UI).
// pr-2xl reserva espacio para el botón X de SheetContent. children permite composición libre.
export function SheetHeader({ className, title, description, children, ...props }: SheetHeaderProps) {
	return (
		<header className={cn("flex flex-col gap-xs p-lg pr-2xl", className)} {...props}>
			{title && <Drawer.Title className="text-heading font-semibold leading-tight">{title}</Drawer.Title>}
			{description && <Drawer.Description className="text-label text-foreground/70 leading-relaxed">{description}</Drawer.Description>}
			{children}
		</header>
	);
}
