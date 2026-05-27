/**
 * Augmentación global de next-intl `IntlMessages` (D-48).
 *
 * Usa `src/modules/intl/locales/en.json` como source-of-truth de la SHAPE.
 * Esto da autocomplete + compile-time check sobre las keys en:
 *   - useTranslations("auth.email").t("required")  ✓ ok
 *   - useTranslations("auth.email").t("typo")      ✗ compile error
 *   - getTranslations({ namespace: "errors" }).t("internal")  ✓ ok
 *
 * Convención: agregar key primero en en.json, luego en es.json antes de commit.
 * Si es.json está incompleto, next-intl loguea warning en runtime pero TS
 * sólo infiere el shape de en.json (D-48 paragraph).
 *
 * NO importar este archivo desde código — es .d.ts, augmenta globals al type-check.
 */
import type messagesEn from "../modules/intl/locales/en.json";

declare global {
	// eslint-disable-next-line @typescript-eslint/no-empty-object-type
	interface IntlMessages extends Messages {}
}

type Messages = typeof messagesEn;
