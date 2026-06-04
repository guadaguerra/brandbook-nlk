/**
 * Source of truth de los tipos de toast soportados v1.
 *
 * `as const` permite reuso como tuple readonly (validator, toaster, renderer) Y como enum runtime.
 * Agregar un tipo requiere sumar acá + extender la lógica de estilos en toaster.tsx + un commit.
 */
export const TOAST_TYPES = ["success", "error", "warning", "info"] as const;

/**
 * Literal union derivada de TOAST_TYPES. Hoy: `"success" | "error" | "warning" | "info"`.
 */
export type ToastType = (typeof TOAST_TYPES)[number];

/**
 * Duración en milisegundos antes del auto-dismiss para la mayoría de los tipos.
 * Los toast de tipo `error` ignoran este valor y quedan sticky (timeout 0).
 */
export const DEFAULT_TOAST_DURATION = 4000;

/**
 * Máximo de toasts visibles simultáneamente en el viewport.
 * Los adicionales quedan en cola y se muestran cuando hay espacio.
 */
export const MAX_VISIBLE_TOASTS = 3;

/**
 * Posición por defecto del viewport de toasts en la pantalla.
 * Overrideable por props en ToastProvider.
 */
export const DEFAULT_TOAST_POSITION = "bottom-right" as const;
