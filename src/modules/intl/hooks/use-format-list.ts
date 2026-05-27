"use client";

import { useCallback } from "react";
import { formatList } from "../helpers/format-list";
import { useTypedLocale } from "./use-typed-locale";

/** Hook que devuelve `formatList` con el locale del provider ya bindeado. */
export function useFormatList() {
	const locale = useTypedLocale();
	return useCallback((items: string[], options?: Intl.ListFormatOptions) => formatList(items, locale, options), [locale]);
}
