"use client";

import { useCallback } from "react";
import { formatDate, formatTime, formatDateTime, formatRelativeTime } from "../helpers/format-date";
import { useTypedLocale } from "./use-typed-locale";

/** Hook que devuelve `formatDate` con el locale del provider ya bindeado. */
export function useFormatDate() {
	const locale = useTypedLocale();
	return useCallback((value: Date | string, options?: Intl.DateTimeFormatOptions) => formatDate(value, locale, options), [locale]);
}

/** Hook que devuelve `formatTime` con el locale del provider ya bindeado. */
export function useFormatTime() {
	const locale = useTypedLocale();
	return useCallback((value: Date | string, options?: Intl.DateTimeFormatOptions) => formatTime(value, locale, options), [locale]);
}

/** Hook que devuelve `formatDateTime` con el locale del provider ya bindeado. */
export function useFormatDateTime() {
	const locale = useTypedLocale();
	return useCallback((value: Date | string, options?: Intl.DateTimeFormatOptions) => formatDateTime(value, locale, options), [locale]);
}

/** Hook que devuelve `formatRelativeTime` (auto-calc desde Date) con el locale del provider ya bindeado. */
export function useFormatRelativeTime() {
	const locale = useTypedLocale();
	return useCallback((date: Date | string, options?: Intl.RelativeTimeFormatOptions) => formatRelativeTime(date, locale, options), [locale]);
}
