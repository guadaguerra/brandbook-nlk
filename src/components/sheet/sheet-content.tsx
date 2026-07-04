"use client";
import { cn } from "@/helpers/cn";
import { Drawer } from "@base-ui/react/drawer";
import * as React from "react";
import { SheetSide, SheetVariant } from "./types";
import { sheetContentVariants } from "./variants";

export interface SheetContentProps extends Omit<React.ComponentProps<typeof Drawer.Popup>, "children"> {
	side?: SheetSide;
	variant?: SheetVariant;
	children?: React.ReactNode;
}

export function SheetContent({ className, side = "right", variant = "solid", children, ...props }: SheetContentProps) {
	return (
		<Drawer.Portal>
			<Drawer.Backdrop
				className={cn(
					"fixed inset-0 bg-(--color-dark)/40",
					"transition-opacity duration-(--duration-base) ease-standard",
					"data-starting-style:opacity-0 data-ending-style:opacity-0",
					"motion-reduce:transition-none",
				)}
			/>
			<Drawer.Viewport className="fixed inset-0 z-50">
				<Drawer.Popup className={cn(sheetContentVariants({ variant, side }), className)} {...props}>
					{children}
				</Drawer.Popup>
			</Drawer.Viewport>
		</Drawer.Portal>
	);
}
