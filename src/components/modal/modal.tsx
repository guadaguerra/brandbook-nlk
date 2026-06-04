"use client";
import * as React from "react";
import { DialogRoot, DialogTrigger, DialogContent, DialogTitle, DialogDescription, DialogClose, DialogCloseButton } from "@/components/dialog";
import { cn } from "@/components/_lib/cn";

// Modal = preset semántico sobre Dialog (centrado, max-w-lg, con botón de cierre incluido).
// Usa el mismo motor Base UI que Dialog — Base UI importado SOLO en dialog/dialog.tsx (D-01).
// Animaciones enter/exit + motion-reduce:* delegadas a DialogContent (Pattern 2).

export function Modal(props: React.ComponentProps<typeof DialogRoot>) {
	return <DialogRoot {...props} />;
}

export function ModalTrigger(props: React.ComponentProps<typeof DialogTrigger>) {
	return <DialogTrigger {...props} />;
}

export function ModalContent({ className, children, ...props }: React.ComponentProps<typeof DialogContent>) {
	return (
		<DialogContent
			className={cn("relative", className)}
			{...props}
		>
			<DialogCloseButton />
			{children}
		</DialogContent>
	);
}

export function ModalTitle(props: React.ComponentProps<typeof DialogTitle>) {
	return <DialogTitle {...props} />;
}

export function ModalDescription(props: React.ComponentProps<typeof DialogDescription>) {
	return <DialogDescription {...props} />;
}

export function ModalClose(props: React.ComponentProps<typeof DialogClose>) {
	return <DialogClose {...props} />;
}
