// Public surface — populated incrementalmente por plans 04-02 (constants/types),
// 04-04 (server queries/actions/validator), 04-05 (provider/script/toggle/hook
// bajo components/). Downstream (Plan 07 layout mount, futuras pages Phase 9)
// importa exclusivamente desde este barrel.
export { THEME_MODES, DEFAULT_THEME } from "./constants/themes";
export type { ThemeMode } from "./constants/themes";
export { getTheme, getUserTheme, getRequestTheme } from "./server/queries";
export { setTheme } from "./server/actions";
export type { SetThemeBody } from "./server/validator";
export { ThemeProvider } from "./components/provider";
export { ThemeScript } from "./components/theme-script";
export { ThemeToggle } from "./components/theme-toggle";
export { useTheme } from "./hooks/use-theme";
