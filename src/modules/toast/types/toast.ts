import { ToastType, ToastVariant } from "../constants/toast";

export type { ToastType, ToastVariant } from "../constants/toast";

/**
 * Representa un toast individual en la cola del manager.
 * Los campos `title` y `description` son strings planos (i18n keys resueltas por el caller).
 */
export type Toast = {
	id: string;

	type: ToastType;

	title?: string;

	description?: string;
	/** Variante visual (glass | soft | solid). Default = provider/DEFAULT_TOAST_VARIANT. */
	variant?: ToastVariant;
	/** Duración en ms hasta auto-dismiss. 0 = sticky (no auto-dismiss). */
	duration: number;
	/** Acción opcional que el usuario puede ejecutar desde el toast. */
	action?: {
		label: string;
		onClick: () => void;
	};
};

/**
 * Opciones que acepta la función base `toast({ ... })` y los métodos por tipo.
 * `type` y `duration` son opcionales para los atajos (success/error/warning/info).
 */
export type ToastOptions = Partial<Omit<Toast, "id">>;
