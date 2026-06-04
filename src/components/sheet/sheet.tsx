"use client";
import * as React from "react";
import { Drawer } from "@base-ui/react/drawer";
import { useTranslations } from "next-intl";
import { X } from "lucide-react";
import { cn } from "@/components/_lib/cn";

// Sheet = side-anchored overlay usando Base UI Drawer (D-01).
// Drawer provee focus-trap, ESC, click-outside, focus-restore y animación nativa de slide.
// Base UI importado SOLO acá (D-01) — consumidores importan @/components/sheet.

export type SheetSide = "left" | "right" | "top" | "bottom";

export interface SheetProps extends React.ComponentProps<typeof Drawer.Root> {}

export function Sheet(props: SheetProps) {
	return <Drawer.Root {...props} />;
}

export function SheetTrigger({ className, ...props }: React.ComponentProps<typeof Drawer.Trigger>) {
	return <Drawer.Trigger className={cn(className)} {...props} />;
}

export interface SheetContentProps extends Omit<React.ComponentProps<typeof Drawer.Popup>, "children"> {
	side?: SheetSide;
	children?: React.ReactNode;
}

export function SheetContent({ className, side = "right", children, ...props }: SheetContentProps) {
	const sideClasses: Record<SheetSide, string> = {
		right: "right-0 top-0 h-full w-80 max-w-full data-[starting-style]:translate-x-full data-[ending-style]:translate-x-full",
		left: "left-0 top-0 h-full w-80 max-w-full data-[starting-style]:-translate-x-full data-[ending-style]:-translate-x-full",
		top: "top-0 left-0 w-full h-80 max-h-full data-[starting-style]:-translate-y-full data-[ending-style]:-translate-y-full",
		bottom: "bottom-0 left-0 w-full h-80 max-h-full data-[starting-style]:translate-y-full data-[ending-style]:translate-y-full",
	};

	return (
		<Drawer.Portal>
			<Drawer.Backdrop
				className={cn(
					"fixed inset-0 bg-black/40",
					"transition-opacity duration-[--duration-base] ease-[--ease-standard]",
					"data-[starting-style]:opacity-0 data-[ending-style]:opacity-0",
					"motion-reduce:transition-none",
				)}
			/>
			<Drawer.Popup
				className={cn(
					"fixed z-50",
					"bg-[--color-popover] text-[--color-popover-foreground] shadow-[--shadow-lg]",
					"overflow-auto p-[--spacing-lg]",
					// Animación de slide — data-[starting-style]/data-[ending-style] applica el translate inicial/final
					"transition-transform duration-[--duration-base] ease-[--ease-emphasized]",
					// Degrade reduced-motion
					"motion-reduce:transition-none",
					// Variante lateral
					sideClasses[side],
					className,
				)}
				{...props}
			>
				{children}
			</Drawer.Popup>
		</Drawer.Portal>
	);
}

export function SheetTitle({ className, ...props }: React.ComponentProps<typeof Drawer.Title>) {
	return (
		<Drawer.Title
			className={cn("text-[--text-heading] font-[--font-weight-semibold] leading-tight mb-[--spacing-sm]", className)}
			{...props}
		/>
	);
}

export function SheetDescription({ className, ...props }: React.ComponentProps<typeof Drawer.Description>) {
	return (
		<Drawer.Description
			className={cn("text-[--text-label] text-[--color-muted-foreground] leading-relaxed", className)}
			{...props}
		/>
	);
}

export function SheetClose({ className, ...props }: React.ComponentProps<typeof Drawer.Close>) {
	const t = useTranslations("ui");
	return (
		<Drawer.Close
			aria-label={props["aria-label"] ?? t("close")}
			className={cn(
				"inline-flex items-center justify-center rounded-[--radius-sm] p-[--spacing-xs]",
				"transition-opacity duration-[--duration-fast] opacity-70 hover:opacity-100",
				"focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[--color-ring]",
				"motion-reduce:transition-none",
				className,
			)}
			{...props}
		/>
	);
}

export function SheetCloseButton({ className, ...props }: Omit<React.ComponentProps<typeof Drawer.Close>, "children">) {
	const t = useTranslations("ui");
	return (
		<Drawer.Close
			aria-label={t("close")}
			className={cn(
				"absolute top-[--spacing-md] right-[--spacing-md]",
				"inline-flex items-center justify-center rounded-[--radius-sm] p-[--spacing-xs]",
				"transition-opacity duration-[--duration-fast] opacity-70 hover:opacity-100",
				"focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[--color-ring]",
				"motion-reduce:transition-none",
				className,
			)}
			{...props}
		>
			<X className="size-4" aria-hidden />
		</Drawer.Close>
	);
}
