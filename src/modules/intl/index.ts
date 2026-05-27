// Public surface — populated incrementalmente por plans 03-02 (constants/types),
// 03-04..03-07 (helpers/queries), 03-06 (setLocale action), 03-12 (LocaleSwitcher).
// Mantiene el import path `@/modules/intl` válido desde día uno.
export { SUPPORTED_LOCALES, DEFAULT_LOCALE } from "./constants/locales";
export type { SupportedLocale } from "./types/locale";
export * from "./helpers";
export { getLocale, getUserLocale, getRequestLocale } from "./server/queries";
export { setLocale } from "./server/actions";
export type { SetLocaleBody } from "./server/validator";
export { LocaleSwitcher } from "./components/locale-switcher";
export * from "./hooks";
