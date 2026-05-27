"use client";

import { useCallback } from "react";
import { formatNumber, formatCurrency, formatPercent, formatCompact, formatUnit, formatByte } from "../helpers/format-number";
import { useTypedLocale } from "./use-typed-locale";

/**
 * Hook que devuelve `formatNumber` con el locale del provider ya bindeado.
 *
 * Uso:
 *   const fn = useFormatNumber();
 *   fn(1234567); // "1,234,567" (en) / "1.234.567" (es)
 */
export function useFormatNumber() {
	const locale = useTypedLocale();
	return useCallback((value: number, options?: Intl.NumberFormatOptions) => formatNumber(value, locale, options), [locale]);
}

/** Hook que devuelve `formatCurrency` con el locale del provider ya bindeado. */
export function useFormatCurrency() {
	const locale = useTypedLocale();
	return useCallback((value: number, currency: string, options?: Intl.NumberFormatOptions) => formatCurrency(value, currency, locale, options), [locale]);
}

/** Hook que devuelve `formatPercent` con el locale del provider ya bindeado. */
export function useFormatPercent() {
	const locale = useTypedLocale();
	return useCallback((value: number, options?: Intl.NumberFormatOptions) => formatPercent(value, locale, options), [locale]);
}

/** Hook que devuelve `formatCompact` con el locale del provider ya bindeado. */
export function useFormatCompact() {
	const locale = useTypedLocale();
	return useCallback((value: number, options?: Intl.NumberFormatOptions) => formatCompact(value, locale, options), [locale]);
}

/** Hook que devuelve `formatUnit` con el locale del provider ya bindeado. */
export function useFormatUnit() {
	const locale = useTypedLocale();
	return useCallback((value: number, unit: string, options?: Intl.NumberFormatOptions) => formatUnit(value, unit, locale, options), [locale]);
}

/** Hook que devuelve `formatByte` con el locale del provider ya bindeado. */
export function useFormatByte() {
	const locale = useTypedLocale();
	return useCallback((bytes: number, options?: Intl.NumberFormatOptions) => formatByte(bytes, locale, options), [locale]);
}
