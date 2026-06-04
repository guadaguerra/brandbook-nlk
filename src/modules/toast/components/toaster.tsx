"use client";
import { Toast } from "@base-ui/react/toast";
import { useTranslations } from "next-intl";
import { X } from "lucide-react";
import type { ToastType } from "../constants/toast";

// Mapeo tipo → clase de color (re-apunta --ui-bg/fg/border via globals.scss .color-* blocks).
// error → danger (convención del template: "danger", no "destructive").
const COLOR_CLASS: Record<ToastType, string> = {
	success: "color-success",
	error: "color-danger",
	warning: "color-warning",
	info: "color-info",
};

function isToastType(value: string | undefined): value is ToastType {
	return value === "success" || value === "error" || value === "warning" || value === "info";
}

/**
 * Viewport portaleado para los toasts. Montado dentro de ToastProvider.
 * Renderiza todos los toasts activos, tipados, animados y accesibles.
 * La región aria-live la gestiona Base UI automáticamente vía el campo `priority` del toast.
 * Animaciones CSS-first off los data-* attrs de Base UI con motion-reduce degradado.
 *
 * Security: renderiza title/description como React children (auto-escaped).
 * NUNCA usar dangerouslySetInnerHTML acá (T-06-07).
 */
export function Toaster() {
	const t = useTranslations("ui");
	const tToast = useTranslations("ui.toast");
	const { toasts } = Toast.useToastManager();

	return (
		<Toast.Viewport
			className={[
				// Posición: bottom-right en desktop, top full-width en mobile
				"fixed z-50 flex flex-col-reverse gap-[--spacing-sm] p-[--spacing-md]",
				"bottom-0 right-0 w-full sm:max-w-sm sm:w-auto",
			].join(" ")}
		>
			{toasts.map((toast) => {
				const type = isToastType(toast.type) ? toast.type : "info";
				const colorClass = COLOR_CLASS[type];
				// Título de fallback usando i18n key si el caller no pasó uno.
				const fallbackTitle = tToast(type);
				const title = toast.title ?? fallbackTitle;

				return (
					<Toast.Root
						key={toast.id}
						toast={toast}
						className={[
							colorClass,
							// Layout y superficie
							"relative flex min-w-[280px] max-w-full items-start gap-[--spacing-sm]",
							"rounded-[--radius-md] border border-[--ui-border]/20 bg-[--ui-bg] p-[--spacing-md]",
							"text-[--ui-fg] shadow-[--shadow-md]",
							// Animación CSS-first off data-* de Base UI
							"transition-[opacity,transform] duration-[--duration-base] ease-[--ease-emphasized]",
							"data-[starting-style]:opacity-0 data-[starting-style]:translate-y-2",
							"data-[ending-style]:opacity-0 data-[ending-style]:translate-y-2",
							// Degrade reduced-motion
							"motion-reduce:transition-none motion-reduce:data-[starting-style]:translate-y-0 motion-reduce:data-[ending-style]:translate-y-0",
						].join(" ")}
					>
						<div className="flex min-w-0 flex-1 flex-col gap-[--spacing-xs]">
							<Toast.Title className="text-[--text-label] font-[--font-weight-medium] leading-snug">{title}</Toast.Title>
							{toast.description && (
								<Toast.Description className="text-[--text-label] font-[--font-weight-regular] opacity-85 leading-snug">{toast.description}</Toast.Description>
							)}
							{toast.actionProps && (
								<Toast.Action
									{...toast.actionProps}
									className="mt-[--spacing-xs] self-start text-[--text-label] font-[--font-weight-medium] underline underline-offset-2 hover:opacity-80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[--color-ring]"
								/>
							)}
						</div>
						<Toast.Close
							aria-label={t("dismiss")}
							className="flex shrink-0 items-center justify-center rounded-[--radius-sm] p-[--spacing-xs] opacity-70 transition-opacity duration-[--duration-fast] hover:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[--color-ring] motion-reduce:transition-none"
						>
							<X className="size-4" aria-hidden />
						</Toast.Close>
					</Toast.Root>
				);
			})}
		</Toast.Viewport>
	);
}
