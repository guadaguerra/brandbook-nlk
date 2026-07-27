"use client";
import { cn } from "@/helpers/cn";
import { X } from "lucide-react";
import { AlertColor, AlertVariant } from "./types";
import { alertVariants } from "./variants";

export type AlertProps = Omit<React.ComponentProps<"div">, "title"> & {
	variant?: AlertVariant;

	color?: AlertColor;

	title?: React.ReactNode;

	icon?: React.ReactNode;

	/** `role="status" aria-live="polite"` en vez del `role="alert"` fijo — opt-in para mensajes informativos no urgentes. */
	status?: boolean;

	/** Muestra un botón de cierre en la esquina superior derecha. */
	dismissible?: boolean;

	/** Callback del botón de cierre. Requiere `dismissible`. */
	onDismiss?: () => void;

	/** aria-label del botón de cierre (clave i18n ya resuelta por el consumidor). */
	dismissLabel?: string;
};

export function Alert({ className, variant, color = "danger", title, icon, status = false, dismissible = false, onDismiss, dismissLabel, ref, children, ...props }: AlertProps) {
	return (
		<div ref={ref} role={status ? "status" : "alert"} aria-live={status ? "polite" : undefined} className={cn(alertVariants({ variant }), color && `color-${color}`, className)} {...props}>
			{/* Icon slot: receives a lucide component per D-24 */}
			{icon && (
				<span className="mt-0.5 shrink-0" aria-hidden>
					{icon}
				</span>
			)}
			<div className="flex flex-col gap-xs">
				{title && <p className="text-label font-semibold">{title}</p>}
				{children && <p className="text-label font-regular">{children}</p>}
			</div>
			{dismissible && (
				<button
					type="button"
					aria-label={dismissLabel}
					onClick={onDismiss}
					className={cn(
						"absolute right-md top-md inline-flex items-center justify-center rounded-sm p-xs",
						"opacity-70 transition-opacity duration-(--duration-fast) hover:opacity-100",
						"focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-(--ui-divider)",
						"motion-reduce:transition-none",
					)}
				>
					<X className="size-4" aria-hidden />
				</button>
			)}
		</div>
	);
}
