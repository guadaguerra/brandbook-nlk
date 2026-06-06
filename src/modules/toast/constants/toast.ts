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
 * Variantes visuales del toast. `glass` (default) = translúcido + blur; `soft` =
 * superficie card con acento de color; `solid` = fondo lleno del color.
 * Overrideable por-toast vía `data.variant` o a nivel provider.
 */
export const TOAST_VARIANTS = ["glass", "soft", "solid", "outline"] as const;
export type ToastVariant = (typeof TOAST_VARIANTS)[number];
export const DEFAULT_TOAST_VARIANT: ToastVariant = "glass";

/**
 * Layout del viewport: `stacked` (apilado Sonner-style, colapsa y expande al hover)
 * o `list` (lista vertical simple). Overrideable por prop en ToastProvider.
 */
export const TOAST_LAYOUTS = ["stacked", "list"] as const;
export type ToastLayout = (typeof TOAST_LAYOUTS)[number];
export const DEFAULT_TOAST_LAYOUT: ToastLayout = "stacked";

/**
 * Posiciones soportadas del viewport en la pantalla.
 */
export const TOAST_POSITIONS = ["top-left", "top-center", "top-right", "bottom-left", "bottom-center", "bottom-right"] as const;
export type ToastPosition = (typeof TOAST_POSITIONS)[number];

/**
 * Posición por defecto del viewport de toasts en la pantalla.
 * Overrideable por props en ToastProvider.
 */
export const DEFAULT_TOAST_POSITION: ToastPosition = "bottom-right";
