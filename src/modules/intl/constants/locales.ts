/**
 * Source of truth de los locales soportados v1.
 *
 * `as const` permite reuso como tuple readonly (matcher, switcher) Y como enum runtime
 * para el schema de Mongoose (`enum: SUPPORTED_LOCALES` en users/model.ts — CONTEXT D-12).
 * Agregar un locale requiere sumar acá + crear messages/{locale}.json + un commit nada más.
 */
export const SUPPORTED_LOCALES = ["en", "es"] as const;

/**
 * Literal union derivada de SUPPORTED_LOCALES. Hoy: `"en" | "es"`.
 */
export type SupportedLocale = (typeof SUPPORTED_LOCALES)[number];

/**
 * Locale usado cuando el cookie está vacío, el Accept-Language no matchea, y `user.locale` es null (CONTEXT D-03 último fallback).
 */
export const DEFAULT_LOCALE: SupportedLocale = "en";
