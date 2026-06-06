"use client";
import * as React from "react";
import { Dialog } from "@base-ui/react/dialog";
import { useTranslations } from "next-intl";
import { X } from "lucide-react";
import { cn } from "@/components/_lib/cn";
import { OVERLAY_SURFACE, type OverlayVariant } from "@/components/_lib/overlay";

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
				"transition-opacity duration-(--duration-base) ease-(--ease-standard)",
				"data-[starting-style]:opacity-0 data-[ending-style]:opacity-0",
				"motion-reduce:transition-none",
				className,
			)}
			{...props}
		/>
	);
}

export type DialogSize = "sm" | "md" | "lg" | "xl" | "full";

const DIALOG_SIZE: Record<DialogSize, string> = {
	sm: "max-w-sm",
	md: "max-w-md",
	lg: "max-w-lg",
	xl: "max-w-2xl",
	full: "max-w-none",
};

export function DialogContent({
	className,
	children,
	size = "md",
	variant = "solid",
	...props
}: React.ComponentProps<typeof Dialog.Popup> & { size?: DialogSize; variant?: OverlayVariant }) {
	return (
		<Dialog.Portal>
			<DialogBackdrop />
			<Dialog.Popup
				className={cn(
					// Posición centrada
					"fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 z-50",
					// Ancho con piso min-w para evitar el shrink-to-fit del popup floating-ui (no colapsa a min-content)
					"w-full min-w-[min(20rem,calc(100vw-2rem))] rounded-lg p-lg shadow-xl",
					DIALOG_SIZE[size],
					OVERLAY_SURFACE[variant],
					// Animación enter/exit
					"transition-[opacity,transform] duration-(--duration-base) ease-(--ease-emphasized)",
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
			className={cn("text-heading font-semibold leading-tight mb-sm", className)}
			{...props}
		/>
	);
}

export function DialogDescription({ className, ...props }: React.ComponentProps<typeof Dialog.Description>) {
	return (
		<Dialog.Description
			className={cn("text-label text-muted-foreground leading-relaxed", className)}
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
				"inline-flex items-center justify-center rounded-sm p-xs",
				"transition-opacity duration-(--duration-fast) opacity-70 hover:opacity-100",
				"focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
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
				"absolute top-md right-md",
				"inline-flex items-center justify-center rounded-sm p-xs",
				"transition-opacity duration-(--duration-fast) opacity-70 hover:opacity-100",
				"focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
				"motion-reduce:transition-none",
				className,
			)}
			{...props}
		>
			<X className="size-4" aria-hidden />
		</Dialog.Close>
	);
}
