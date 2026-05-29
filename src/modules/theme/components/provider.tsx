"use client";

import { createContext, useEffect, useState, type ReactNode } from "react";
import { setTheme as setThemeAction } from "../server/actions";
import { THEME_MODES, type ThemeMode } from "../constants/themes";

type ResolvedTheme = "light" | "dark";

type ThemeContextValue = {
	theme: ThemeMode;
	resolvedTheme: ResolvedTheme;
	systemTheme: ResolvedTheme;
	setTheme: (next: ThemeMode) => Promise<void>;
};

export const ThemeContext = createContext<ThemeContextValue | null>(null);

type ThemeProviderProps = {
	theme: ThemeMode;
	children: ReactNode;
};

/**
 * Puente entre el tema resuelto server-side y el árbol cliente.
 *
 * Diseño:
 *   - El listener de `matchMedia('(prefers-color-scheme: dark)')` queda SIEMPRE montado
 *     (D-38): el `systemTheme` se mantiene actualizado aunque el usuario tenga una
 *     preferencia explícita, habilitando UI tipo "System (currently: dark)" sin remount.
 *   - El effect de DOM sync (D-39) cubre dos casos en uno: cambio explícito de `theme`
 *     y swap del OS cuando la preferencia activa es `"system"`.
 *   - `setTheme` aplica update optimista local + rollback si el server action falla
 *     (D-40), re-throwing el error para que la UI lo capture.
 *   - `setTheme` se declara como función plana dentro del componente — React Compiler
 *     memoiza la closure automáticamente (AGENTS.md Stack table: "no manual useMemo/
 *     wiring esperado"). Wiring manual contradice la convención y produce
 *     doble-memoization bajo el compiler (WR-01 closure).
 *   - El lazy initializer de `systemTheme` lee `document.documentElement` (single source
 *     of truth ya seteada por <ThemeScript /> antes del primer paint), evitando la
 *     hydration-time drift que produciría leer `window.matchMedia` durante SSR (WR-03).
 *     El branch SSR retorna `"light"` (estable, igual al fallback del inline script);
 *     el effect post-mount lo refresca al valor real apenas el cliente toma control.
 *
 * NOTA: el inline `<ThemeScript />` ya seteó `data-theme` + `color-scheme` antes del
 * primer paint; el effect 2 solo refresca cuando el cliente cambia el resolved.
 */
export function ThemeProvider({ theme: initial, children }: ThemeProviderProps) {
	const [theme, setThemeState] = useState<ThemeMode>(initial);
	const [systemTheme, setSystemTheme] = useState<ResolvedTheme>(() => {
		if (typeof document !== "undefined") {
			const current = document.documentElement.getAttribute("data-theme");
			if (current === "dark" || current === "light") return current;
		}
		return "light";
	});
	const resolvedTheme: ResolvedTheme = theme === "system" ? systemTheme : theme;

	useEffect(() => {
		const mq = window.matchMedia("(prefers-color-scheme: dark)");
		const handler = (e: MediaQueryListEvent) => setSystemTheme(e.matches ? "dark" : "light");
		mq.addEventListener("change", handler);
		return () => mq.removeEventListener("change", handler);
	}, []);

	useEffect(() => {
		const html = document.documentElement;
		html.setAttribute("data-theme", resolvedTheme);
		html.style.colorScheme = resolvedTheme;
	}, [resolvedTheme]);

	async function setTheme(next: ThemeMode) {
		if (!THEME_MODES.includes(next)) return;
		const previous = theme;
		setThemeState(next);
		const [error] = await setThemeAction({ theme: next });
		if (error) {
			setThemeState(previous);
			throw error;
		}
	}

	return <ThemeContext.Provider value={{ theme, resolvedTheme, systemTheme, setTheme }}>{children}</ThemeContext.Provider>;
}
