"use client";
import { cn } from "@/helpers/cn";
import { Popover as BasePopover } from "@base-ui/react/popover";
import * as React from "react";
import { usePopoverStore } from "./store";

export function PopoverTrigger({ className, children, ...props }: React.ComponentProps<typeof BasePopover.Trigger>) {
	const { triggerRef } = usePopoverStore();
	// Mergea el trigger sobre el elemento hijo cuando es un único elemento (evita anidar <button> en <button>);
	// texto/fragments plano cae al <button> propio de Base UI. Mismo patrón que Tooltip/Dialog/Sheet — el typeof
	// reemplaza a React.isValidElement porque este último misfirea con children memoizados bajo el React Compiler.
	const isElementChild = typeof children === "object" && children !== null && !Array.isArray(children);
	const childProp = isElementChild ? { render: children as React.ReactElement } : { children };
	return <BasePopover.Trigger ref={triggerRef} className={cn(className)} {...props} {...childProp} />;
}
