"use client";
import { useState } from "react";
import { Toast } from "@base-ui/react/toast";
import { createToastManager, ToastManagerContext } from "../store/toast";
import { Toaster } from "./toaster";
import {
	MAX_VISIBLE_TOASTS,
	DEFAULT_TOAST_VARIANT,
	DEFAULT_TOAST_LAYOUT,
	DEFAULT_TOAST_POSITION,
	type ToastVariant,
	type ToastLayout,
	type ToastPosition,
} from "../constants/toast";

export type ToastProviderProps = {
	children: React.ReactNode;
	/** Máximo de toasts visibles simultáneamente. Overridea MAX_VISIBLE_TOASTS. */
	limit?: number;
	/** Duración por defecto en ms. Overridea DEFAULT_TOAST_DURATION. */
	timeout?: number;
	/** Variante visual por defecto (overrideable por-toast vía data.variant). Default glass. */
	variant?: ToastVariant;
	/** Layout del viewport: stacked (default) o list. */
	layout?: ToastLayout;
	/** Posición del viewport en pantalla. Default bottom-right. */
	position?: ToastPosition;
};

/**
 * Bridge del módulo toast. Monta el Context del manager, el Toast.Provider de Base UI,
 * y renderiza el Toaster (viewport portaleado) dentro del árbol.
 *
 * Lazy init con `useState`: el manager se crea UNA sola vez por provider, sin
 * leer `.current` durante render (regla `react-hooks/refs`).
 *
 * Montado en root layout (Plan 06-08). El consumidor solo llama useToast().
 */
export function ToastProvider({
	children,
	limit = MAX_VISIBLE_TOASTS,
	timeout,
	variant = DEFAULT_TOAST_VARIANT,
	layout = DEFAULT_TOAST_LAYOUT,
	position = DEFAULT_TOAST_POSITION,
}: ToastProviderProps) {
	// Lazy init — misma convención que SessionProvider: useState, NOT ref-based init.
	const [manager] = useState(() => createToastManager());

	return (
		<ToastManagerContext.Provider value={manager}>
			<Toast.Provider toastManager={manager} limit={limit} timeout={timeout}>
				<Toaster variant={variant} layout={layout} position={position} />
				{children}
			</Toast.Provider>
		</ToastManagerContext.Provider>
	);
}
