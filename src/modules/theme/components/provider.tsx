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
 * Bridge entre el tema resuelto server-side y el árbol cliente.
 *
 * Estrategia (D-13, D-14, D-38, D-39, D-40):
 *   - El theme inicial viene del server. Cookie + user preference resueltos
 *     en getTheme(). Mantiene consistencia SSR-client en el primer render.
 *   - Listener de matchMedia siempre montado. systemTheme se mantiene
 *     actualizado aunque la preferencia activa sea explícita, habilitando
 *     UI tipo "System (actualmente: dark)" sin remount.
 *   - El effect de DOM sync setea data-theme SOLO para preferencias
 *     explícitas. Cuando theme === "system" remueve el attr y delega al CSS
 *     `@media (prefers-color-scheme: dark)` en globals.scss. Esto mantiene
 *     server y client perfectamente alineados — server tampoco emite attr
 *     en "system" — cero hydration mismatch.
 *   - setTheme aplica update optimista local + rollback si el server action
 *     falla. Re-throw para que la UI lo capture.
 *
 * SSR safety: systemTheme inicia en "light" en server porque matchMedia no
 * existe. El effect mount inicial lo refresca al valor real apenas el
 * cliente toma control. Consumidores que leen systemTheme directamente, ej.
 * un toggle con indicador "actualmente", ven el flip post-mount — es UX
 * correcto, no FOUC: el paint inicial ya está pintado por el CSS @media.
 */
export function ThemeProvider({ theme: initial, children }: ThemeProviderProps) {
	const [theme, setThemeState] = useState<ThemeMode>(initial);
	const [systemTheme, setSystemTheme] = useState<ResolvedTheme>("light");
	const resolvedTheme: ResolvedTheme = theme === "system" ? systemTheme : theme;

	useEffect(() => {
		const mq = window.matchMedia("(prefers-color-scheme: dark)");
		const update = (matches: boolean) => setSystemTheme(matches ? "dark" : "light");
		update(mq.matches);
		const handler = (e: MediaQueryListEvent) => update(e.matches);
		mq.addEventListener("change", handler);
		return () => mq.removeEventListener("change", handler);
	}, []);

	useEffect(() => {
		const html = document.documentElement;
		if (theme === "system") {
			html.removeAttribute("data-theme");
		} else {
			html.setAttribute("data-theme", theme);
		}
	}, [theme]);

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
