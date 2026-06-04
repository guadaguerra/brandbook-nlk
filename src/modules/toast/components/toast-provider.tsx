"use client";
import { useState } from "react";
import { Toast } from "@base-ui/react/toast";
import { createToastManager, ToastManagerContext } from "../store/toast";
import { Toaster } from "./toaster";
import { MAX_VISIBLE_TOASTS } from "../constants/toast";

export type ToastProviderProps = {
	children: React.ReactNode;
	/** Máximo de toasts visibles simultáneamente. Overridea MAX_VISIBLE_TOASTS. */
	limit?: number;
	/** Duración por defecto en ms. Overridea DEFAULT_TOAST_DURATION. */
	timeout?: number;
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
export function ToastProvider({ children, limit = MAX_VISIBLE_TOASTS, timeout }: ToastProviderProps) {
	// Lazy init — misma convención que SessionProvider: useState, NOT ref-based init.
	const [manager] = useState(() => createToastManager());

	return (
		<ToastManagerContext.Provider value={manager}>
			<Toast.Provider toastManager={manager} limit={limit} timeout={timeout}>
				<Toaster />
				{children}
			</Toast.Provider>
		</ToastManagerContext.Provider>
	);
}
