"use client";
import * as React from "react";
import { Popover } from "@base-ui/react/popover";
import { useTranslations } from "next-intl";
import { X } from "lucide-react";
import { cn } from "@/components/_lib/cn";
import { OVERLAY_SURFACE, type OverlayVariant } from "@/components/_lib/overlay";

// Popover anclado con click-outside + ESC via Base UI (D-01).
// Base UI importado SOLO acá — consumidores importan @/components/popover.

export function PopoverRoot(props: React.ComponentProps<typeof Popover.Root>) {
	return <Popover.Root {...props} />;
}

export function PopoverTrigger({ className, ...props }: React.ComponentProps<typeof Popover.Trigger>) {
	return <Popover.Trigger className={cn(className)} {...props} />;
}

export function PopoverContent({ className, children, variant = "solid", sideOffset = 6, ...props }: React.ComponentProps<typeof Popover.Positioner> & { variant?: OverlayVariant }) {
	return (
		<Popover.Portal>
			<Popover.Positioner
				className="z-50"
				sideOffset={sideOffset}
				{...props}
			>
				<Popover.Popup
					className={cn(
						// min-w piso (consistente con Menu) para evitar el shrink-to-fit del popup floating-ui
						"min-w-[12rem] rounded-md p-md shadow-lg",
						OVERLAY_SURFACE[variant],
						// Animación enter/exit
						"transition-[opacity,transform] duration-(--duration-base) ease-(--ease-emphasized)",
						"data-[starting-style]:opacity-0 data-[starting-style]:scale-95",
						"data-[ending-style]:opacity-0 data-[ending-style]:scale-95",
						// Degrade reduced-motion
						"motion-reduce:transition-none motion-reduce:data-[starting-style]:scale-100 motion-reduce:data-[ending-style]:scale-100",
						className,
					)}
				>
					{children}
				</Popover.Popup>
			</Popover.Positioner>
		</Popover.Portal>
	);
}

export function PopoverTitle({ className, ...props }: React.ComponentProps<typeof Popover.Title>) {
	return (
		<Popover.Title
			className={cn("text-label font-semibold leading-snug mb-xs", className)}
			{...props}
		/>
	);
}

export function PopoverDescription({ className, ...props }: React.ComponentProps<typeof Popover.Description>) {
	return (
		<Popover.Description
			className={cn("text-label text-muted-foreground leading-relaxed", className)}
			{...props}
		/>
	);
}

export function PopoverClose({ className, ...props }: React.ComponentProps<typeof Popover.Close>) {
	const t = useTranslations("ui");
	return (
		<Popover.Close
			aria-label={props["aria-label"] ?? t("close")}
			className={cn(
				"inline-flex items-center justify-center rounded-sm p-xs",
				"transition-opacity duration-(--duration-fast) opacity-70 hover:opacity-100",
				"focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
				"motion-reduce:transition-none",
				className,
			)}
			{...props}
		>
			{props.children ?? <X className="size-4" aria-hidden />}
		</Popover.Close>
	);
}
