// Public surface. Downstream — root layout mount, futuras pages — importa
// exclusivamente desde este barrel.
//
// El dark mode lo resuelve CSS, via @media prefers-color-scheme dark mas
// los overrides en [data-theme] dentro de globals.scss. No hay inline
// script pre-paint: cero JS en el critical path, cero hydration mismatch.
// Ver AGENTS.md, seccion Theming, Dark mode strategy.
export { THEME_MODES, DEFAULT_THEME } from "./constants/themes";
export type { ThemeMode } from "./constants/themes";
export { getTheme, getUserTheme, getRequestTheme } from "./server/queries";
export { setTheme } from "./server/actions";
export type { SetThemeBody } from "./server/validator";
export { ThemeProvider } from "./components/provider";
export { ThemeToggle } from "./components/theme-toggle";
export { useTheme } from "./hooks/use-theme";
