"use client";
import { cn } from "@/helpers/cn";
import { Drawer } from "@base-ui/react/drawer";
import * as React from "react";

export function SheetTrigger({ className, children, ...props }: React.ComponentProps<typeof Drawer.Trigger>) {
	// Mergea el trigger sobre el elemento hijo cuando es un único elemento (evita anidar <button> en <button>);
	// texto/fragments plano cae al <button> propio de Base UI. Mismo patrón que Tooltip/Dialog — el typeof reemplaza a
	// React.isValidElement porque este último misfirea con children memoizados bajo el React Compiler.
	const isElementChild = typeof children === "object" && children !== null && !Array.isArray(children);
	const childProp = isElementChild ? { render: children as React.ReactElement } : { children };
	return <Drawer.Trigger className={cn(className)} {...props} {...childProp} />;
}
