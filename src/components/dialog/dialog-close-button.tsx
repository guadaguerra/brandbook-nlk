"use client";
import { cn } from "@/helpers/cn";
import { Dialog } from "@base-ui/react/dialog";
import { X } from "lucide-react";
import { useTranslations } from "next-intl";
import * as React from "react";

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
				"focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-(--ui-divider)",
				"motion-reduce:transition-none",
				className,
			)}
			{...props}
		>
			<X className="size-4" aria-hidden />
		</Dialog.Close>
	);
}
