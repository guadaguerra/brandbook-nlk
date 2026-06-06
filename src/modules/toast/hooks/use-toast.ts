"use client";
import { use } from "react";
import { ToastManagerContext } from "../store/toast";
import { DEFAULT_TOAST_DURATION } from "../constants/toast";
import type { ToastOptions, ToastType } from "../types/toast";

type ToastShorthandOptions = Omit<ToastOptions, "type">;

type ToastPromiseMessages = {
	loading: string;
	success: string;
	error: string;
};

/**
 * Accede al API D-13 del módulo toast desde cualquier client component.
 * Lanza si se usa fuera de ToastProvider — patrón idéntico a useAuth/useTheme.
 *
 * Security: los mensajes que pasan por toast.error / toast.promise error branch
 * deben ser copy i18n genérica (ui.error.generic), nunca internals de Exception.
 * Los códigos reales van a Logger.onLog / Exception.onReport (AGENTS Observability).
 */
export function useToast() {
	const maybeManager = use(ToastManagerContext);
	if (!maybeManager) throw new Error("useToast must be used within a ToastProvider");
	const manager = maybeManager;

	// Función base: mapea las opciones del template al shape de Base UI manager.
	// `duration` → `timeout` (Base UI usa timeout; 0 = sticky, Infinity no es válido).
	function base(opts: ToastOptions & { type: ToastType }) {
		const { duration, action, variant, ...rest } = opts;
		const timeout = duration === Infinity || duration === undefined ? 0 : duration;
		return manager.add({
			...rest,
			timeout,
			// variant viaja en `data` (payload custom de Base UI); el Toaster lo lee.
			...(variant ? { data: { variant } } : {}),
			...(action ? { actionProps: { onClick: action.onClick, children: action.label } } : {}),
		});
	}

	// Métodos tipados por tipo (D-13).
	function success(msg: string, opts: ToastShorthandOptions = {}) {
		return base({ type: "success", title: msg, duration: DEFAULT_TOAST_DURATION, ...opts });
	}

	function error(msg: string, opts: ToastShorthandOptions = {}) {
		// error es sticky por default (D-15). Infinity → 0 en el mapper arriba.
		return base({ type: "error", title: msg, duration: Infinity, ...opts });
	}

	function warning(msg: string, opts: ToastShorthandOptions = {}) {
		return base({ type: "warning", title: msg, duration: DEFAULT_TOAST_DURATION, ...opts });
	}

	function info(msg: string, opts: ToastShorthandOptions = {}) {
		return base({ type: "info", title: msg, duration: DEFAULT_TOAST_DURATION, ...opts });
	}

	// Dismiss un toast por id.
	function dismiss(id?: string) {
		manager.close(id);
	}

	// toast.promise: muestra loading → await → success o error (D-13).
	// Delega al manager de Base UI que maneja el flujo internamente.
	// Re-throws en caso de error para que el caller pueda manejarlo.
	async function promise<T>(p: Promise<T>, messages: ToastPromiseMessages): Promise<T> {
		return manager.promise(p, {
			loading: messages.loading,
			success: messages.success,
			error: messages.error,
		});
	}

	// Función base pública para calls con type explícito.
	function toast(opts: ToastOptions & { type: ToastType }) {
		return base(opts);
	}

	return Object.assign(toast, { success, error, warning, info, dismiss, promise });
}
