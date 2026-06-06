// Public surface del módulo toast. Downstream — root layout mount, client components —
// importa exclusivamente desde este barrel.
//
// Construido sobre el Toast primitive de Base UI (@base-ui/react/toast), envuelto
// detrás de este módulo: los consumidores nunca importan Base UI directamente (D-25).
// Patrón: <ToastProvider> montado en root layout, useToast() consumido desde cualquier
// client component sin que el consumidor monte nada. API D-13 completa.
export { TOAST_TYPES, DEFAULT_TOAST_DURATION, MAX_VISIBLE_TOASTS, TOAST_VARIANTS, TOAST_LAYOUTS, TOAST_POSITIONS } from "./constants/toast";
export type { ToastType, ToastVariant, ToastLayout, ToastPosition } from "./constants/toast";
export type { Toast, ToastOptions } from "./types/toast";
export { ToastProvider, type ToastProviderProps } from "./components/toast-provider";
export { useToast } from "./hooks/use-toast";
// Store internals no exportados: manager factory, context, viewport component.
// Quedan dentro del módulo, como ThemeContext en theme/.
