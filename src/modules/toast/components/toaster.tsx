"use client";
import * as React from "react";
import { Toast } from "@base-ui/react/toast";
import { useTranslations } from "next-intl";
import { X, CheckCircle2, XCircle, AlertTriangle, Info, type LucideIcon } from "lucide-react";
import { cn } from "@/components/_lib/cn";
import type { ToastType } from "../constants/toast";
import type { ToastVariant, ToastLayout, ToastPosition } from "../constants/toast";

// tipo → clase de color (re-apunta --ui-bg/fg/border via globals.scss .color-* blocks).
// error → danger (convención del template: "danger", no "destructive").
const COLOR_CLASS: Record<ToastType, string> = {
	success: "color-success",
	error: "color-danger",
	warning: "color-warning",
	info: "color-info",
};

// tipo → ícono lucide (D-24: named imports, sin registry dinámico).
const ICON: Record<ToastType, LucideIcon> = {
	success: CheckCircle2,
	error: XCircle,
	warning: AlertTriangle,
	info: Info,
};

// variant → clases de superficie. La transform de apilado vive en globals.scss `.toast`.
const VARIANT_CLASS: Record<ToastVariant, string> = {
	glass: "bg-(--ui-bg)/15 backdrop-blur-xl border border-(--ui-bg)/30 text-foreground",
	soft: "bg-card border border-border text-foreground",
	solid: "bg-(--ui-bg) text-(--ui-fg) border border-(--ui-bg)",
	outline: "bg-popover border-2 border-(--ui-bg) text-foreground",
};

function isToastType(value: string | undefined): value is ToastType {
	return value === "success" || value === "error" || value === "warning" || value === "info";
}

export type ToasterProps = {
	variant: ToastVariant;
	layout: ToastLayout;
	position: ToastPosition;
};

/**
 * Viewport portaleado para los toasts (Base UI auto-portalea el Viewport).
 * Layout `stacked` (apilado Sonner-style) o `list`; estilos de apilado en globals.scss `.toast`.
 * variant resuelto por-toast (`toast.data.variant`) con fallback al default del provider.
 *
 * Security: title/description como React children (auto-escaped). NUNCA dangerouslySetInnerHTML (T-06-07).
 */
export function Toaster({ variant: defaultVariant, layout, position }: ToasterProps) {
	const t = useTranslations("ui");
	const tToast = useTranslations("ui.toast");
	const { toasts } = Toast.useToastManager();

	return (
		<Toast.Viewport className="toaster" data-layout={layout} data-position={position}>
			{toasts.map((toast, index) => {
				const type = isToastType(toast.type) ? toast.type : "info";
				const variant = (toast.data as { variant?: ToastVariant } | undefined)?.variant ?? defaultVariant;
				const Icon = ICON[type];
				const title = toast.title ?? tToast(type);
				const iconColor = variant === "solid" ? "text-(--ui-fg)" : "text-(--ui-text)";

				return (
					<Toast.Root
						key={toast.id}
						toast={toast}
						// --stack-pos: 0 = newest = front (the toasts array is newest-first).
						style={{ "--stack-pos": index } as React.CSSProperties}
						className={cn("toast", COLOR_CLASS[type], VARIANT_CLASS[variant], "flex w-full items-start gap-sm rounded-lg p-md shadow-lg")}
					>
						<Icon className={cn("mt-0.5 size-5 shrink-0", iconColor)} aria-hidden />
						<div className="flex min-w-0 flex-1 flex-col gap-2xs">
							<Toast.Title className="text-label font-semibold leading-snug">{title}</Toast.Title>
							{toast.description && <Toast.Description className="text-label leading-snug opacity-80">{toast.description}</Toast.Description>}
							{toast.actionProps && (
								<Toast.Action
									{...toast.actionProps}
									className="mt-2xs self-start text-label font-medium underline underline-offset-2 hover:opacity-80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
								/>
							)}
						</div>
						<Toast.Close
							aria-label={t("dismiss")}
							className="flex shrink-0 cursor-pointer items-center justify-center rounded-sm p-2xs opacity-70 transition-opacity duration-(--duration-fast) hover:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring motion-reduce:transition-none"
						>
							<X className="size-4" aria-hidden />
						</Toast.Close>
					</Toast.Root>
				);
			})}
		</Toast.Viewport>
	);
}
