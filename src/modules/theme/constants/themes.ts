/**
 * Source of truth de los modos de tema soportados v1.
 *
 * `as const` permite reuso como tuple readonly (validator, provider, toggle, inline script) Y como enum runtime
 * para el schema de Mongoose (`enum: THEME_MODES` en users/model.ts — CONTEXT D-20).
 * Agregar un modo requiere sumar acá + extender la lógica de aplicación (clase en `<html>`, fallback resolver) + un commit.
 */
export const THEME_MODES = ["light", "dark", "system"] as const;

/**
 * Literal union derivada de THEME_MODES. Hoy: `"light" | "dark" | "system"`.
 */
export type ThemeMode = (typeof THEME_MODES)[number];

/**
 * Modo usado cuando el cookie está vacío y `user.theme` es null. `"system"` porque el usuario moderno espera que la UI respete su preferencia de OS por default (CONTEXT D-20).
 */
export const DEFAULT_THEME: ThemeMode = "system";
