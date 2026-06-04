"use client";
import * as React from "react";
import { Dialog } from "@base-ui/react/dialog";
import { useTranslations } from "next-intl";
import { X } from "lucide-react";
import { cn } from "@/components/_lib/cn";

// Dialog.Root passthrough — controlado o incontrolado.
export function DialogRoot(props: React.ComponentProps<typeof Dialog.Root>) {
	return <Dialog.Root {...props} />;
}

export function DialogTrigger({ className, ...props }: React.ComponentProps<typeof Dialog.Trigger>) {
	return <Dialog.Trigger className={cn(className)} {...props} />;
}

export function DialogPortal(props: React.ComponentProps<typeof Dialog.Portal>) {
	return <Dialog.Portal {...props} />;
}

export function DialogBackdrop({ className, ...props }: React.ComponentProps<typeof Dialog.Backdrop>) {
	return (
		<Dialog.Backdrop
			className={cn(
				"fixed inset-0 bg-black/40",
				"transition-opacity duration-[--duration-base] ease-[--ease-standard]",
				"data-[starting-style]:opacity-0 data-[ending-style]:opacity-0",
				"motion-reduce:transition-none",
				className,
			)}
			{...props}
		/>
	);
}

export function DialogContent({ className, children, ...props }: React.ComponentProps<typeof Dialog.Popup>) {
	return (
		<Dialog.Portal>
			<DialogBackdrop />
			<Dialog.Popup
				className={cn(
					// Posición centrada
					"fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 z-50",
					// Superficie
					"w-full max-w-lg rounded-[--radius-lg] bg-[--color-popover] p-[--spacing-lg] shadow-[--shadow-lg]",
					"text-[--color-popover-foreground]",
					// Animación enter/exit
					"transition-[opacity,transform] duration-[--duration-base] ease-[--ease-emphasized]",
					"data-[starting-style]:opacity-0 data-[starting-style]:scale-95",
					"data-[ending-style]:opacity-0 data-[ending-style]:scale-95",
					// Degrade reduced-motion
					"motion-reduce:transition-none motion-reduce:data-[starting-style]:scale-100 motion-reduce:data-[ending-style]:scale-100",
					className,
				)}
				{...props}
			>
				{children}
			</Dialog.Popup>
		</Dialog.Portal>
	);
}

export function DialogTitle({ className, ...props }: React.ComponentProps<typeof Dialog.Title>) {
	return (
		<Dialog.Title
			className={cn("text-[--text-heading] font-[--font-weight-semibold] leading-tight mb-[--spacing-sm]", className)}
			{...props}
		/>
	);
}

export function DialogDescription({ className, ...props }: React.ComponentProps<typeof Dialog.Description>) {
	return (
		<Dialog.Description
			className={cn("text-[--text-label] text-[--color-muted-foreground] leading-relaxed", className)}
			{...props}
		/>
	);
}

export function DialogClose({ className, ...props }: React.ComponentProps<typeof Dialog.Close>) {
	const t = useTranslations("ui");
	return (
		<Dialog.Close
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

// Botón de cierre con icono X preconstruido para la esquina del popup.
// Patrón confirm/cancel: componer dos DialogClose (uno "Cancelar", uno "Confirmar" + acción).
export function DialogCloseButton({ className, ...props }: Omit<React.ComponentProps<typeof Dialog.Close>, "children">) {
	const t = useTranslations("ui");
	return (
		<Dialog.Close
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
		</Dialog.Close>
	);
}
