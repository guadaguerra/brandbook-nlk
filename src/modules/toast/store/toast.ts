"use client";
import type { ToastManager } from "@base-ui/react/toast";
import { Toast } from "@base-ui/react/toast";
import { createContext } from "react";

// Re-export del tipo del manager para uso interno en el módulo.
export type { ToastManager };

/**
 * Crea un manager de toasts de Base UI.
 * Wrapper explícito para facilitar la consistencia con el resto de módulos.
 */
export function createToastManager(): ToastManager {
	return Toast.createToastManager();
}

/**
 * Context del toast manager. Null fuera del proveedor — el hook valida y lanza error claro.
 * Patrón idéntico a SessionStoreContext y ThemeContext: `| null` es obligatorio.
 */
export const ToastManagerContext = createContext<ToastManager | null>(null);
