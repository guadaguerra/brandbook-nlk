"use client";

import { useLocale } from "next-intl";
import type { SupportedLocale } from "../types/locale";

/**
 * Typed wrapper de `useLocale()` de next-intl. Devuelve `SupportedLocale` (literal union)
 * en lugar del `string` genérico — evita `as SupportedLocale` casts repetidos en consumers.
 *
 * Safety: el provider en `src/app/layout.tsx` siempre monta con un `SupportedLocale`
 * resuelto por `getLocale()` server-side (chain user → cookie → AL → default). El cast
 * es seguro en runtime.
 *
 * Ejemplo:
 *   const locale = useTypedLocale();
 *   formatCurrency(99.95, "USD", locale);  // type-safe, sin cast
 */
export function useTypedLocale(): SupportedLocale {
	return useLocale() as SupportedLocale;
}
