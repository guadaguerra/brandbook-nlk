/**
 * Smoke check de las primitives foundations (FOUND-01).
 *
 * Corre con: `bun run check:foundations`
 *
 * Verifica que ExceptionCode y DBCollection emiten en runtime y que
 * Exception.isException / Exception.from funcionan sobre objetos serializados —
 * regression del bug `declare enum` que vivía en src/types/global.d.ts pre-Phase-1
 * (ver .planning/research/PITFALLS.md Pitfall 1).
 *
 * Phase 10 (Testing) migrará estos asserts a Vitest formal. Mientras tanto,
 * este script puede engancharse a Husky pre-commit (Phase 11 / DEVX) o correrse
 * manualmente al revisar cambios sobre `src/services/exception.ts`.
 *
 * Exit codes:
 *   0 — todas las invariantes pasaron.
 *   1 — al menos una invariante falló (la primera falla aborta el script).
 */
import { existsSync } from "node:fs";
import { readFile } from "node:fs/promises";
import { z } from "zod";
import { LOCALE_COOKIE, LOCALE_COOKIE_MAX_AGE, THEME_STORAGE, THEME_STORAGE_MAX_AGE, CORRELATION_HEADER, CORRELATION_ID_LENGTH } from "@/constants";
import { DBCollection } from "@/modules/database";
import { SUPPORTED_LOCALES, DEFAULT_LOCALE } from "@/modules/intl/constants/locales";
import { matchAcceptLanguage } from "@/modules/intl/helpers/accept-language";
import { formatNumber, formatCurrency, formatCompact, formatUnit, formatByte } from "@/modules/intl/helpers/format-number";
import { formatDate, formatTime, formatDateTime, formatRelativeTime } from "@/modules/intl/helpers/format-date";
import { THEME_MODES, DEFAULT_THEME } from "@/modules/theme/constants/themes";
import { ThemeProvider, ThemeToggle, useTheme, getTheme, getUserTheme, getRequestTheme, setTheme } from "@/modules/theme";
import { SetThemeBody } from "@/modules/theme/server/validator";
import { getEmailService, registerEmailDriver, MOCK_DRIVER as EMAIL_MOCK_DRIVER } from "@/modules/email";
import type { EmailTemplate, EmailService } from "@/modules/email";
import { getUploadService, registerUploadDriver } from "@/modules/upload";
import type { UploadService } from "@/modules/upload";
import { createObject } from "@/modules/forms";
import { createArray } from "@/modules/forms/contexts/array";
import { equals } from "@/modules/forms/functions/equals";
import { distillIssue } from "@/modules/forms/functions/distill-issue";
import { zodSyncValidator, getFieldConfig } from "@/modules/forms/functions/zod-adapter";
import { getErrors } from "@/modules/forms/functions/control";
import * as formsControlFns from "@/modules/forms/functions/control";
import { Exception, ExceptionCode } from "@/services/exception";
import { correlation } from "@/services/correlation";
import { Logger } from "@/services/logger";
import type { LogEntry } from "@/services/logger";
import { safe } from "@/services/safe";
import { serialize } from "@/services/serialize";
import { validate } from "@/services/validate";
import { SignJWT } from "jose";
import { SESSION_SECRET } from "@/constants/environments";
import { hashPassword, verifyPassword, DUMMY_HASH } from "@/modules/session/server/password";
import { signSessionToken, verifySessionToken } from "@/modules/session/server/jwt";

const logger = new Logger("scripts/check-foundations");

function assert(condition: unknown, message: string): asserts condition {
	if (!condition) {
		logger.error(`FAIL: ${message}`);
		process.exit(1);
	}
	logger.info(`OK:   ${message}`);
}

// 1. ExceptionCode emite en runtime (FOUND-01 — bug del `declare enum`).
assert(typeof ExceptionCode === "object", "ExceptionCode existe en runtime (no es undefined)");
assert(ExceptionCode.USER_NOT_FOUND === "USER_NOT_FOUND", "ExceptionCode.USER_NOT_FOUND emite en runtime con el valor correcto");

// 2. DBCollection emite en runtime (FOUND-01 — mismo bug, mismo fix).
assert(typeof DBCollection === "object", "DBCollection existe en runtime (no es undefined)");
assert(DBCollection.USERS === "users", "DBCollection.USERS emite en runtime con el valor correcto");

// 3. Exception.isException reconoce ExceptionPrimitive serializado.
assert(Exception.isException({ code: "USER_NOT_FOUND" }), "Exception.isException reconoce un primitive con `code` válido");
assert(!Exception.isException({ code: "NOT_A_REAL_CODE" }), "Exception.isException rechaza un primitive con `code` desconocido");
assert(!Exception.isException(null), "Exception.isException rechaza null");
assert(!Exception.isException("string"), "Exception.isException rechaza un string crudo");

// 3.b BR-01 — prototype pollution: propiedades heredadas de Object.prototype NO son ExceptionCodes.
assert(!Exception.isException({ code: "toString" }), "Exception.isException rechaza `toString` (Object.prototype)");
assert(!Exception.isException({ code: "hasOwnProperty" }), "Exception.isException rechaza `hasOwnProperty` (Object.prototype)");
assert(!Exception.isException({ code: "__proto__" }), "Exception.isException rechaza `__proto__`");

// 4. Exception.from reconstruye con el code preservado.
const restored = Exception.from({ code: "USER_NOT_FOUND", status: 404 });
assert(restored instanceof Exception, "Exception.from devuelve una instancia de Exception sobre primitive válido");
assert(restored.code === "USER_NOT_FOUND", "Exception.from preserva el `code` original");
assert(restored.status === 404, "Exception.from preserva el `status` original");

// 4.b BR-02 — `status` no-numérico se rechaza y cae al default 500.
const stringStatus = Exception.from({ code: "USER_NOT_FOUND", status: "404" as unknown as number });
assert(stringStatus.status === 500, "Exception.from descarta `status` no-numérico y usa default 500");
assert(typeof stringStatus.status === "number", "Exception.from garantiza `status` typeof number");

// 5. Bonus: validar que los 9 nuevos códigos de FOUND-02 existen en runtime.
const newCodes = [
	"INVALID_CREDENTIALS",
	"EMAIL_NOT_VERIFIED",
	"USER_ALREADY_EXISTS",
	"INVALID_RESET_TOKEN",
	"EXPIRED_RESET_TOKEN",
	"WEAK_PASSWORD",
	"TOKEN_INVALID",
	"RATE_LIMITED",
	"EMAIL_TAKEN",
] as const;
for (const code of newCodes) {
	assert(ExceptionCode[code] === code, `FOUND-02 — ExceptionCode.${code} declarado en runtime`);
}

// 6. Phase 2 (plan 02-03) — DB_URI_REQUIRED emite en runtime.
assert(ExceptionCode.DB_URI_REQUIRED === "DB_URI_REQUIRED", "Phase 2 (D-25) — ExceptionCode.DB_URI_REQUIRED declarado en runtime");

// 7. Phase 2 (plan 02-07) — serialize stringifica ObjectId via duck-type.
const fakeObjectId = { toHexString: () => "abc123", toString: () => "abc123" };
const serializedObjectId = serialize({ id: fakeObjectId, name: "test" });
assert(
	(serializedObjectId as { id: unknown }).id === "abc123",
	"Phase 2 (DB-03) — serialize() detecta ObjectId via toHexString() y devuelve el string",
);

// 8. Phase 2 (plan 02-07) — serialize tolera ciclos sin stack overflow (WeakSet cycle-guard).
const cyclic: { name: string; self?: unknown } = { name: "cycle" };
cyclic.self = cyclic;
let cycleHandled = false;
try {
	serialize(cyclic);
	cycleHandled = true;
} catch {
	cycleHandled = false;
}
assert(cycleHandled, "Phase 2 (DB-03) — serialize() tolera referencias cíclicas (WeakSet)");

// 9. Phase 2 (plan 02-07) — safe() enmascara errores sensibles (status >= 500 + prefijo DB_).
const maskedDb = await safe(async (): Promise<never> => {
	throw new Exception("DB_URI_REQUIRED", 500, { message: "db.uri.required" });
})();
assert(maskedDb[0] !== null, "Phase 2 (D-42) — safe() devolvió error envelope cuando se lanzó DB_URI_REQUIRED");
assert(maskedDb[0]?.code === "INTERNAL_SERVER_ERROR", "Phase 2 (D-42) — safe() enmascara DB_URI_REQUIRED → INTERNAL_SERVER_ERROR");
assert(maskedDb[0]?.status === 500, "Phase 2 (D-42) — masked error status === 500");
assert(
	typeof maskedDb[0]?.details === "object" && (maskedDb[0]?.details as { message?: string })?.message === "errors.internal",
	"Phase 2 (D-42) — masked error details.message === \"errors.internal\" (Phase 3 traducirá)",
);
assert(maskedDb[1] === null, "Phase 2 (D-42) — masked envelope's data slot is null");

// 10. Phase 2 (plan 02-07) — safe() deja pasar 4xx no-sensibles transparentes (INVALID_CREDENTIALS).
const passInvalidCreds = await safe(async (): Promise<never> => {
	throw new Exception("INVALID_CREDENTIALS", 401, { message: "auth.invalid_credentials" });
})();
assert(passInvalidCreds[0]?.code === "INVALID_CREDENTIALS", "Phase 2 (D-42) — safe() deja pasar INVALID_CREDENTIALS sin enmascarar");
assert(passInvalidCreds[0]?.status === 401, "Phase 2 (D-42) — INVALID_CREDENTIALS status preservado === 401");

// 11. Phase 2 (plan 02-07) — safe() deja pasar USER_NOT_FOUND (404, no-sensitive prefix).
const passUserNotFound = await safe(async (): Promise<never> => {
	throw new Exception("USER_NOT_FOUND", 404, { message: "user.not_found" });
})();
assert(passUserNotFound[0]?.code === "USER_NOT_FOUND", "Phase 2 (D-42) — safe() deja pasar USER_NOT_FOUND sin enmascarar");
assert(passUserNotFound[0]?.status === 404, "Phase 2 (D-42) — USER_NOT_FOUND status preservado === 404");

// 12. Phase 2 post-review (CR-02) — serialize cycle-guard libera refs en unwind,
// shared references (caso típico de populate) se preservan correctamente.
const sharedRef = { name: "shared" };
const sharedSerialized = serialize({ author: sharedRef, lastEditor: sharedRef });
assert(
	(sharedSerialized as { author: { name: string } | null; lastEditor: { name: string } | null }).author?.name === "shared",
	"Phase 2 post-review (CR-02) — serialize preserva shared ref en primer sibling",
);
assert(
	(sharedSerialized as { author: { name: string } | null; lastEditor: { name: string } | null }).lastEditor?.name === "shared",
	"Phase 2 post-review (CR-02) — serialize preserva shared ref en segundo sibling (no false positive cycle)",
);

// 13. Phase 2 post-review (CR-01) — Mongoose-like Document.toJSON() invoke strippea password.
// Simula el contrato del Document devuelto por Model.create + el schema toJSON transform.
// Mongoose Documents NO son plain objects (tienen Document.prototype), así que el branch
// `!isPlainObject && toString` los procesa via toString() → leakea TODOS los campos.
// El template requiere `.toJSON()` explícito en signUp (commit 611251e) para producir POJO seguro.
class FakeMongooseDocument {
	_id = "abc123";
	password = "plaintext-secret";
	name = "test";
	email = "test@example.com";
	toJSON() {
		return { uid: "u1", id: 1, name: "test", email: "test@example.com" };
	}
	toString() {
		return `{ _id: 'abc123', password: 'plaintext-secret', name: 'test' }`;
	}
}
const fakeDoc = new FakeMongooseDocument();
const safeView = serialize(fakeDoc.toJSON());
assert(
	!("password" in (safeView as object)),
	"Phase 2 post-review (CR-01) — Document.toJSON() applied antes de serialize() omite password",
);
// Documenta la unsafe path: si alguien serializa el Document raw, serialize cae al branch
// `!isPlainObject && toString` y devuelve el toString() que leakea. El contrato del template:
// SIEMPRE invocar .toJSON() en Mongoose Documents antes de devolverlos.
const unsafeView = serialize(fakeDoc) as unknown as string;
assert(
	typeof unsafeView === "string" && unsafeView.includes("password"),
	"Phase 2 post-review (CR-01) — serialize(Document raw) leakea via toString (contract: usar .toJSON())",
);

// 14. Phase 3 — LOCALE_COOKIE constant exists in derived constants.
assert(typeof LOCALE_COOKIE === "string" && LOCALE_COOKIE.endsWith(":locale"), "Phase 3 (D-10) — LOCALE_COOKIE derivado de APP_NAME y termina en :locale");
assert(typeof LOCALE_COOKIE_MAX_AGE === "number" && LOCALE_COOKIE_MAX_AGE === 60 * 60 * 24 * 365, "Phase 3 (D-10) — LOCALE_COOKIE_MAX_AGE === 1 año en seconds");

// 15. Phase 3 — SUPPORTED_LOCALES + DEFAULT_LOCALE exposed by intl module.
assert(
	Array.isArray(SUPPORTED_LOCALES) && (SUPPORTED_LOCALES as readonly string[]).includes("en") && (SUPPORTED_LOCALES as readonly string[]).includes("es"),
	"Phase 3 (D-09) — SUPPORTED_LOCALES contiene en + es",
);
assert(DEFAULT_LOCALE === "en", "Phase 3 (D-09) — DEFAULT_LOCALE === 'en'");

// 16. Phase 3 — matchAcceptLanguage funciona sobre header standard.
assert(matchAcceptLanguage("es-AR,es;q=0.9,en;q=0.8", SUPPORTED_LOCALES) === "es", "Phase 3 — matchAcceptLanguage('es-AR,es;q=0.9') === 'es' (prefix match)");
assert(matchAcceptLanguage("en-US,en;q=0.9", SUPPORTED_LOCALES) === "en", "Phase 3 — matchAcceptLanguage('en-US') === 'en' (prefix match)");
assert(matchAcceptLanguage("fr-FR,fr;q=0.9", SUPPORTED_LOCALES) === null, "Phase 3 — matchAcceptLanguage devuelve null cuando ningún locale matchea");
assert(matchAcceptLanguage("", SUPPORTED_LOCALES) === null, "Phase 3 — matchAcceptLanguage tolera header vacío");

// 17. Phase 3 — formatNumber + formatCurrency + formatDate work for en + es.
// NOTA: usamos 7 dígitos para forzar el thousands separator en ambos locales — CLDR `es`
// hereda `minimumGroupingDigits=2` de España, por lo que números de 4 dígitos NO agrupan
// (1234 → "1234", pero 1234567 → "1.234.567"). Con un valor >= 100000 el rule aplica.
assert(formatNumber(1234567.89, "en").includes("1,234"), "Phase 3 — formatNumber('en') usa coma como separador miles");
assert(formatNumber(1234567.89, "es").includes("1.234"), "Phase 3 — formatNumber('es') usa punto como separador miles");
assert(formatCurrency(99.95, "USD", "en").includes("$"), "Phase 3 — formatCurrency('USD','en') incluye $");
const dateStr = formatDate("2026-01-15T00:00:00Z", "es");
assert(typeof dateStr === "string" && dateStr.length > 0, "Phase 3 — formatDate retorna string no-vacío para es");

// 18. Phase 3 — validate() ahora devuelve details.fields flat object (NO details.params).
const TestBody = z.object({ email: z.email("auth.email.required"), name: z.string().min(1, "auth.name.required") });
const [validateError] = await validate(TestBody, { email: "invalid", name: "" });
assert(validateError !== null, "Phase 3 — validate retorna error sobre input inválido");
assert(typeof validateError?.details === "object", "Phase 3 (D-14) — validate details es object");
const detailsFields = (validateError?.details as { fields?: Record<string, string> })?.fields;
assert(typeof detailsFields === "object" && detailsFields !== null, "Phase 3 (D-14) — validate devuelve details.fields object");
assert(detailsFields?.email === "auth.email.required", "Phase 3 (D-14) — fields.email contiene la i18n key del zod message");
assert(detailsFields?.name === "auth.name.required", "Phase 3 (D-14) — fields.name contiene la i18n key");
assert(!("params" in (validateError?.details ?? {})), "Phase 3 (D-14) — details NO contiene .params (shape antiguo retirado)");

// 19. Phase 3 — catalogs en.json + es.json tienen IDENTICAL key structure (deep equality).
const en = (await import("../src/modules/intl/locales/en.json")).default as Record<string, unknown>;
const es = (await import("../src/modules/intl/locales/es.json")).default as Record<string, unknown>;
function flattenKeys(obj: Record<string, unknown>, prefix = ""): string[] {
	return Object.entries(obj).flatMap(([k, v]) => (typeof v === "object" && v !== null ? flattenKeys(v as Record<string, unknown>, prefix + k + ".") : [prefix + k]));
}
const enKeys = flattenKeys(en).sort();
const esKeys = flattenKeys(es).sort();
assert(JSON.stringify(enKeys) === JSON.stringify(esKeys), "Phase 3 (D-36) — intl/locales/en.json y intl/locales/es.json tienen IDENTICAL key shape");
assert(enKeys.includes("errors.internal"), "Phase 3 (D-38) — errors.internal está en catalog");
assert(enKeys.includes("errors.locale_invalid"), "Phase 3 (D-49) — errors.locale_invalid está en catalog");
assert(enKeys.includes("db.uri.required"), "Phase 3 — db.uri.required está en catalog");

// 20. Phase 3 post-review (CR-01) — Date formatters tolerate Invalid Date input.
// Pre-fix: formatRelativeTime (entonces relativeFromNow) crasheaba con TypeError porque
// UNITS.find(...)! retornaba undefined para NaN diff. formatDate/Time/DateTime tiraban
// RangeError de Intl.DateTimeFormat. Post-fix: todas devuelven "" graceful.
assert(formatDate("not-a-date", "en") === "", "Phase 3 post-review (CR-01) — formatDate(Invalid) devuelve ''");
assert(formatTime("not-a-date", "en") === "", "Phase 3 post-review (CR-01) — formatTime(Invalid) devuelve ''");
assert(formatDateTime("not-a-date", "en") === "", "Phase 3 post-review (CR-01) — formatDateTime(Invalid) devuelve ''");
assert(formatRelativeTime("not-a-date", "en") === "", "Phase 3 post-review (CR-01) — formatRelativeTime(Invalid) devuelve '' (no TypeError)");

// 21. Phase 3 post-review (CR-01) — Valid Date input sigue funcionando post-fix.
const threeDaysAgo = new Date(Date.now() - 3 * 86400 * 1000);
const frt = formatRelativeTime(threeDaysAgo, "es");
assert(typeof frt === "string" && frt.length > 0, "Phase 3 post-review (CR-01) — formatRelativeTime(valid Date) sigue devolviendo string no-vacío");

// 22. Phase 3 post-change — formatCompact abrevia números grandes en notación compacta.
assert(formatCompact(1234567, "en") === "1.2M", "Phase 3 post-change — formatCompact(1234567,'en') === '1.2M'");
assert(formatCompact(1500, "en").toUpperCase().includes("K"), "Phase 3 post-change — formatCompact(1500,'en') incluye 'K' (thousands)");
assert(formatCompact(1234567, "es").includes("M"), "Phase 3 post-change — formatCompact(1234567,'es') incluye 'M' (millones)");

// 23. Phase 3 post-change — formatUnit formatea con units CLDR.
assert(formatUnit(15, "kilometer", "en") === "15 km", "Phase 3 post-change — formatUnit(15,'kilometer','en') === '15 km'");
assert(formatUnit(2, "hour", "en", { unitDisplay: "long" }).includes("hour"), "Phase 3 post-change — formatUnit con unitDisplay:'long' incluye 'hour'");

// 24. Phase 3 post-change — formatByte auto-selecciona unit por magnitud (SI 1000-based).
assert(formatByte(500, "en").includes("byte"), "Phase 3 post-change — formatByte(500) usa unit 'byte'");
assert(formatByte(1024, "en").includes("kB"), "Phase 3 post-change — formatByte(1024) salta a kB");
assert(formatByte(2_500_000, "en").includes("MB"), "Phase 3 post-change — formatByte(2_500_000) salta a MB");
assert(formatByte(5_000_000_000, "es").includes("GB"), "Phase 3 post-change — formatByte(5_000_000_000) salta a GB");

// =============================================================================
// Phase 4 — Theming (CSS vars + Tailwind 4)
// =============================================================================

// 25. Phase 4 — THEME_STORAGE constant derivado de APP_NAME.
assert(typeof THEME_STORAGE === "string" && THEME_STORAGE.endsWith(":theme"), "Phase 4 (D-10) — THEME_STORAGE derivado de APP_NAME y termina en :theme");
assert(typeof THEME_STORAGE_MAX_AGE === "number" && THEME_STORAGE_MAX_AGE === 60 * 60 * 24 * 365, "Phase 4 (D-10) — THEME_STORAGE_MAX_AGE === 1 año en seconds");

// 26. Phase 4 — THEME_MODES + DEFAULT_THEME exposed by theme constants.
assert(Array.isArray(THEME_MODES) && THEME_MODES.length === 3, "Phase 4 (D-20) — THEME_MODES tiene 3 modos");
assert(
	(THEME_MODES as readonly string[]).includes("light") && (THEME_MODES as readonly string[]).includes("dark") && (THEME_MODES as readonly string[]).includes("system"),
	"Phase 4 (D-20) — THEME_MODES contiene light, dark, system",
);
assert(DEFAULT_THEME === "system", "Phase 4 (D-20) — DEFAULT_THEME === 'system'");

// 27. Phase 4 — @/modules/theme barrel expone todos los símbolos públicos.
assert(
	typeof getTheme === "function" &&
		typeof setTheme === "function" &&
		typeof useTheme === "function" &&
		typeof ThemeProvider === "function" &&
		typeof ThemeToggle === "function" &&
		typeof getUserTheme === "function" &&
		typeof getRequestTheme === "function",
	"Phase 4 (D-21) — @/modules/theme barrel expone getTheme/setTheme/useTheme/ThemeProvider/ThemeToggle/getUserTheme/getRequestTheme",
);

// 28. Phase 4 — globals.scss CSS-first dark mode strategy.
// El template resuelve dark mode con CSS plano: @media (prefers-color-scheme: dark)
// gated por :root:not([data-theme]) para "system", + [data-theme="dark"] override
// para preferencia explícita. Sin inline script, sin hydration mismatch.
const scss = await readFile("src/app/globals.scss", "utf8");
assert(!/@theme inline\s*\{/.test(scss), "Phase 4 (THEME-01) — globals.scss NO contiene bloque @theme inline");
assert(/\[data-theme="dark"\]/.test(scss), 'Phase 4 (THEME-01) — globals.scss contiene selector [data-theme="dark"] para override explícito');
assert(/@media\s*\(prefers-color-scheme:\s*dark\)\s*\{[\s\S]*?:root:not\(\[data-theme\]\)/.test(scss), 'Phase 4 — globals.scss contiene @media (prefers-color-scheme: dark) gated por :root:not([data-theme]) para resolver theme=system');
assert(/color-scheme:\s*(light|dark|light dark)/.test(scss), "Phase 4 — globals.scss declara color-scheme en root selectors para native UI (scrollbars, form controls)");

// 29. Phase 4 — anti-patterns: no tailwind.config.{js,ts,mjs}.
const hasTailwindConfigJs = existsSync("tailwind.config.js");
const hasTailwindConfigTs = existsSync("tailwind.config.ts");
const hasTailwindConfigMjs = existsSync("tailwind.config.mjs");
assert(!hasTailwindConfigJs && !hasTailwindConfigTs && !hasTailwindConfigMjs, "Phase 4 (THEME-01) — no existe tailwind.config.{js,ts,mjs}");

// 30. Phase 4 — anti-pattern: next-themes no instalado.
const pkg = JSON.parse(await readFile("package.json", "utf8")) as { dependencies?: Record<string, string>; devDependencies?: Record<string, string> };
assert(!JSON.stringify(pkg.dependencies ?? {}).includes("next-themes") && !JSON.stringify(pkg.devDependencies ?? {}).includes("next-themes"), "Phase 4 (THEME-01) — no se instaló next-themes");

// 31. Phase 4 — stub removal: environments.ts no contiene THEME_STORAGE.
const envSrc = await readFile("src/constants/environments.ts", "utf8");
assert(!envSrc.includes("THEME_STORAGE"), "Phase 4 (THEME-05, RESEARCH OQ4) — environments.ts no contiene stub THEME_STORAGE");

// 32. Phase 4 — dot-notation refactor (Plan 06): setLocale escribe "preferences.locale".
const setLocaleSrc = await readFile("src/modules/intl/server/actions.ts", "utf8");
assert(setLocaleSrc.includes('"preferences.locale": data.locale'), "Phase 4 (D-50) — setLocale usa dot-notation 'preferences.locale'");
// NOTA: chequeamos el shape flat sólo dentro del findOneAndUpdate (el `return { locale: data.locale }` es shape legítimo de retorno público).
assert(!/findOneAndUpdate\([^)]*,\s*\{\s*locale:\s*data\.locale\s*\}/.test(setLocaleSrc), "Phase 4 (D-50) — setLocale ya NO usa el shape flat { locale: data.locale } en findOneAndUpdate");

// 33. Phase 4 — getUserLocale referencia preferences?.locale.
const getUserLocaleSrc = await readFile("src/modules/intl/server/queries.ts", "utf8");
assert(getUserLocaleSrc.includes("preferences?.locale"), "Phase 4 (D-51) — getUserLocale TODO referencia user.preferences?.locale");

// 34. Phase 4 — SetThemeBody validator behavior (D-32 + D-53).
const okThemeParse = await SetThemeBody.safeParseAsync({ theme: "dark" });
assert(okThemeParse.success === true, "Phase 4 (D-32) — SetThemeBody acepta theme: dark");
const badThemeParse = await SetThemeBody.safeParseAsync({ theme: "invalid" });
assert(badThemeParse.success === false, "Phase 4 (D-32) — SetThemeBody rechaza theme: invalid");
assert(
	badThemeParse.success === false && badThemeParse.error.issues[0].message === "errors.theme_invalid",
	"Phase 4 (D-32, D-53) — SetThemeBody surfaces i18n key errors.theme_invalid",
);

// 35. Phase 4 — layout.tsx debe ser CSS-first dark mode (sin inline script,
// sin suppressHydrationWarning). El attr data-theme solo se emite cuando la
// preferencia es explícita ("light"|"dark"); para "system" se omite y CSS
// resuelve via @media. Cualquier futuro refactor que reintroduzca un script
// pre-paint o suprima warnings de hidratación debe tripear este gate.
const layoutSrc = await readFile("src/app/layout.tsx", "utf8");
assert(!/ThemeScript/.test(layoutSrc), "Phase 4 — layout.tsx NO importa ni monta <ThemeScript /> (dark mode es CSS-first)");
assert(!/suppressHydrationWarning/.test(layoutSrc), "Phase 4 — layout.tsx NO usa suppressHydrationWarning (no hay mutación pre-hidratación)");
assert(/data-theme=\{[^}]*theme[^}]*!==[^}]*"system"[^}]*\?[^}]*theme[^}]*:[^}]*undefined[^}]*\}/.test(layoutSrc), 'Phase 4 (D-29) — layout.tsx setea data-theme solo cuando theme !== "system"');

// 36. Phase 4 — catalog deltas: nuevos keys presentes en en + es.
assert(enKeys.includes("errors.theme_invalid") && esKeys.includes("errors.theme_invalid"), "Phase 4 (D-53) — errors.theme_invalid presente en en + es");
assert(enKeys.includes("settings.theme.title") && esKeys.includes("settings.theme.title"), "Phase 4 (D-54) — settings.theme.title presente en en + es");
assert(enKeys.includes("settings.theme.light") && esKeys.includes("settings.theme.light"), "Phase 4 (D-54) — settings.theme.light presente en en + es");
assert(enKeys.includes("settings.theme.dark") && esKeys.includes("settings.theme.dark"), "Phase 4 (D-54) — settings.theme.dark presente en en + es");
assert(enKeys.includes("settings.theme.system") && esKeys.includes("settings.theme.system"), "Phase 4 (D-54) — settings.theme.system presente en en + es");

// =============================================================================
// Phase 5 — Adapters & Observability Hooks (ADPT-01..07)
// =============================================================================

// D-51 #1 — getEmailService + getUploadService return mocks without throwing (ADPT-01 + ADPT-03).
const emailSvc = getEmailService();
assert(typeof emailSvc?.send === "function", "Phase 5 (D-51 #1) — getEmailService() returns mock by default sans throw");
const uploadSvc = getUploadService();
assert(typeof uploadSvc?.put === "function", "Phase 5 (D-51 #1) — getUploadService() returns mock by default sans throw");

// D-51 #2 — registerEmailDriver cache bust: re-register 'mock' driver triggers Logger.warn
// and busts cache so next getEmailService() returns the new driver (ADPT-02 + T-V10).
// Capture warn entries in a separate array to avoid capturedFromOnLog being overwritten
// by assert()'s own logger.info() call between registration and assertion.
const emailWarnEntries: LogEntry[] = [];
const unsubLogger2 = Logger.onLog((entry) => { if (entry.level === "warn") emailWarnEntries.push(entry); });
const fakeEmailSvc = { send: async () => ({ id: "fake-1" }) } as unknown as EmailService;
registerEmailDriver(EMAIL_MOCK_DRIVER, () => fakeEmailSvc);
const resolvedEmailSvc = getEmailService();
unsubLogger2();
assert(resolvedEmailSvc === fakeEmailSvc, "Phase 5 (D-51 #2) — registerEmailDriver overrides existing 'mock' and busts cache; next getEmailService() returns new driver");
const emailOverrideWarn = emailWarnEntries.find((e) => e.tag === "email/factory" && /already registered/.test(String(e.messages?.[0])));
assert(
	emailOverrideWarn !== undefined,
	"Phase 5 (D-51 #2 + T-V10) — re-register fires Logger.warn (auditable override)",
);

// Restore original mock for downstream invariants.
// Exception to D-48: direct mock import is allowed ONLY in this smoke script for post-override restoration. Production code MUST use getEmailService().
const { mockEmailService } = await import("../src/modules/email/server/adapters/mock");
registerEmailDriver(EMAIL_MOCK_DRIVER, () => mockEmailService);

// D-51 #2 — registerUploadDriver cache bust mirror (ADPT-04 + T-V10).
const uploadWarnEntries: LogEntry[] = [];
const unsubLoggerUpload = Logger.onLog((entry) => { if (entry.level === "warn") uploadWarnEntries.push(entry); });
const fakeUploadSvc = { put: async () => ({ url: "fake://url", key: "fake-key" }), delete: async () => {} } as unknown as UploadService;
registerUploadDriver("mock", () => fakeUploadSvc);
const resolvedUploadSvc = getUploadService();
unsubLoggerUpload();
assert(resolvedUploadSvc === fakeUploadSvc, "Phase 5 (D-51 #2) — registerUploadDriver overrides existing 'mock' and busts cache; next getUploadService() returns new driver");
const uploadOverrideWarn = uploadWarnEntries.find((e) => e.tag === "upload/factory" && /already registered/.test(String(e.messages?.[0])));
assert(
	uploadOverrideWarn !== undefined,
	"Phase 5 (D-51 #2 + T-V10) — upload re-register fires Logger.warn (auditable override)",
);

// Restore original upload mock.
const { mockUploadService } = await import("../src/modules/upload/server/adapters/mock");
registerUploadDriver("mock", () => mockUploadService);

// D-51 #3 + #4 — Logger.onLog receives entries + unsubscribe removes handler (ADPT-05).
// Using an array to avoid TS control-flow narrowing to 'never' on the null guard.
const captured3Entries: LogEntry[] = [];
const off3 = Logger.onLog((e) => { captured3Entries.push(e); });
new Logger("smoke-test").info("hello", { foo: 1 });
const captured3 = captured3Entries[0];
assert(
	captured3 !== undefined && captured3.level === "info" && captured3.tag === "smoke-test" && Array.isArray(captured3.messages) && captured3.messages.length === 2,
	"Phase 5 (D-51 #3) — Logger.onLog handler receives entry with {level, tag, timestamp, messages}",
);
assert(captured3 !== undefined && captured3.timestamp instanceof Date, "Phase 5 (D-51 #3) — LogEntry.timestamp is a Date");
off3();
const captured3AfterUnsub: LogEntry[] = [];
const off3Check = Logger.onLog((e) => { captured3AfterUnsub.push(e); });
// Note: off3 already called above; now testing that off3 removed the first handler.
// We register a second handler to verify the first is gone, but we need a simpler check:
// just log again and see if captured3Entries grew (it shouldn't since off3 was called).
const captured3Len = captured3Entries.length;
new Logger("smoke-test").info("after-unsub");
off3Check();
assert(captured3Entries.length === captured3Len, "Phase 5 (D-51 #4) — Logger.onLog returned unsubscribe removes handler from registry");

// D-51 #5 — Exception.onReport fires for EMAIL_SEND_FAILED + EMAIL_DRIVER_NOT_REGISTERED, both via safe() catch (ADPT-06 + D-29).
const reportedExceptions: { code: string; context: { source: string; correlationId?: string } }[] = [];
const offReport = Exception.onReport((exc, ctx) => {
	reportedExceptions.push({ code: String(exc.code), context: { source: ctx.source, correlationId: ctx.correlationId } });
});

// EMAIL_SEND_FAILED (visible 424, _FAILED suffix → shouldReport via suffix branch).
const failingEmailAction = safe(async () => {
	throw new Exception("EMAIL_SEND_FAILED", 424, { message: "errors.email_send_failed" });
});
await failingEmailAction();

// EMAIL_DRIVER_NOT_REGISTERED (sensitive 500, EMAIL_DRIVER_ prefix → shouldReport via isSensitive).
const failingDriverAction = safe(async () => {
	throw new Exception("EMAIL_DRIVER_NOT_REGISTERED", 500, { driver: "nonexistent" });
});
await failingDriverAction();

assert(
	reportedExceptions.some((r) => r.code === "EMAIL_SEND_FAILED" && r.context.source === "safe-catch"),
	"Phase 5 (D-51 #5) — Exception.onReport fires for EMAIL_SEND_FAILED (visible business failure, _FAILED suffix)",
);
assert(
	reportedExceptions.some((r) => r.code === "EMAIL_DRIVER_NOT_REGISTERED" && r.context.source === "safe-catch"),
	"Phase 5 (D-51 #5) — Exception.onReport fires for EMAIL_DRIVER_NOT_REGISTERED with REAL code (dispatch BEFORE masking, D-29 ordering)",
);

// D-51 #6 — Exception.onReport does NOT fire for WRONG_CREDENTIALS (ADPT-06 negative).
const beforeCount = reportedExceptions.length;
const wrongCredsAction = safe(async () => {
	throw new Exception("WRONG_CREDENTIALS", 401, { message: "auth.wrong_credentials" });
});
await wrongCredsAction();
assert(reportedExceptions.length === beforeCount, "Phase 5 (D-51 #6) — Exception.onReport does NOT fire for WRONG_CREDENTIALS (4xx, no _FAILED suffix, not sensitive)");
offReport();

// D-51 #7 — correlation.run produces LogEntry with correlationId (ADPT-07).
const scopedEntries: LogEntry[] = [];
const offScope = Logger.onLog((e) => { if (e.tag === "smoke-test") scopedEntries.push(e); });
correlation.run("X-abc-test", () => new Logger("smoke-test").info("scoped"));
offScope();
const withScopeEntry = scopedEntries[0];
assert(withScopeEntry !== undefined && withScopeEntry.correlationId === "X-abc-test", "Phase 5 (D-51 #7) — correlation.run scope produces LogEntry with correlationId");

// D-51 #8 — outside correlation.run, correlationId is undefined (ADPT-07).
const unscopedEntries: LogEntry[] = [];
const offNoScope = Logger.onLog((e) => { if (e.tag === "smoke-test") unscopedEntries.push(e); });
new Logger("smoke-test").info("unscoped");
offNoScope();
const noScopeEntry = unscopedEntries[0];
assert(noScopeEntry !== undefined && noScopeEntry.correlationId === undefined, "Phase 5 (D-51 #8) — outside correlation.run, LogEntry.correlationId is undefined");

// D-51 #9 — two parallel correlation.run blocks don't contaminate (ADPT-07 + Success #5 + T-V5 ALS contamination).
const captureA: string[] = [];
const captureB: string[] = [];
const offA = Logger.onLog((e) => { if (e.tag === "scope-a") captureA.push(e.correlationId ?? "(none)"); });
const offB = Logger.onLog((e) => { if (e.tag === "scope-b") captureB.push(e.correlationId ?? "(none)"); });

await Promise.all([
	correlation.run("ID-A", async () => {
		await new Promise<void>((resolve) => setImmediate(resolve));
		new Logger("scope-a").info("from-A");
	}),
	correlation.run("ID-B", async () => {
		await new Promise<void>((resolve) => setImmediate(resolve));
		new Logger("scope-b").info("from-B");
	}),
]);

assert(captureA.every((id) => id === "ID-A") && captureA.length > 0, "Phase 5 (D-51 #9) — parallel correlation.run('ID-A', ...) yields ONLY 'ID-A' in scope-a entries");
assert(captureB.every((id) => id === "ID-B") && captureB.length > 0, "Phase 5 (D-51 #9) — parallel correlation.run blocks are ALS-isolated, no contamination (T-V5)");
offA();
offB();

// D-51 #10 — EMAIL_SEND_FAILED status 424 visible; EMAIL_DRIVER_NOT_REGISTERED status 500 masked (D-30 status table).
const sendFailedResult = await safe(async () => { throw new Exception("EMAIL_SEND_FAILED", 424, { message: "errors.email_send_failed" }); })();
assert(sendFailedResult[0]?.code === "EMAIL_SEND_FAILED" && sendFailedResult[0]?.status === 424, "Phase 5 (D-51 #10) — EMAIL_SEND_FAILED status 424 is VISIBLE to client (not masked)");

const driverNotRegResult = await safe(async () => { throw new Exception("EMAIL_DRIVER_NOT_REGISTERED", 500, { driver: "x" }); })();
assert(driverNotRegResult[0]?.code === "INTERNAL_SERVER_ERROR" && driverNotRegResult[0]?.status === 500, "Phase 5 (D-51 #10) — EMAIL_DRIVER_NOT_REGISTERED is MASKED to INTERNAL_SERVER_ERROR/500");

// Wave-0 A — Exception constructor reads correlation.get() and writes details.correlationId (RESEARCH Wave-0 A).
const exWithId = correlation.run("ctor-abc", () => new Exception("USER_NOT_FOUND", 404));
assert((exWithId.details as { correlationId?: string } | undefined)?.correlationId === "ctor-abc", "Phase 5 (Wave-0 A) — Exception constructor reads correlation.get() and writes to details.correlationId");

// Wave-0 B — outside scope, constructor omits the key (RESEARCH Wave-0 B).
const exNoId = new Exception("USER_NOT_FOUND", 404);
assert(exNoId.details === undefined || !("correlationId" in (exNoId.details ?? {})), "Phase 5 (Wave-0 B) — outside correlation.run, new Exception() does NOT add correlationId to details");

// Wave-0 C — Exception.from preserves existing correlationId (round-trip safety, RESEARCH Wave-0 C).
// The inboundId in the primitive wins over the active ALS scope id.
const exRehydrated = correlation.run("OUTER", () => Exception.from({ code: "USER_NOT_FOUND", status: 404, details: { correlationId: "INNER-from-network" } }));
assert((exRehydrated.details as { correlationId?: string } | undefined)?.correlationId === "INNER-from-network", "Phase 5 (Wave-0 C) — Exception.from preserves serialized details.correlationId (existing wins over active scope)");

// Wave-0 D — nanoid(12) matches inbound regex (RESEARCH Wave-0 D + T-V5 shared accept-shape).
const { nanoid } = await import("nanoid");
const generated = nanoid(CORRELATION_ID_LENGTH);
const INBOUND_REGEX = /^[\w-]{1,128}$/;
assert(INBOUND_REGEX.test(generated), "Phase 5 (Wave-0 D + T-V5) — nanoid(CORRELATION_ID_LENGTH) output matches inbound x-request-id regex /^[\\w-]{1,128}$/");
assert(generated.length === CORRELATION_ID_LENGTH, "Phase 5 (Wave-0 D) — nanoid(CORRELATION_ID_LENGTH) produces exactly CORRELATION_ID_LENGTH chars");

// Wave-0 E — discriminated-union compile-only assertion (RESEARCH Wave-0 E).
// tsc validates at build time; bun runtime is a no-op.
// EmailTemplate is imported at top-level — extract + assign validates the union shape at compile time.
const _emailUnionCheck: Extract<EmailTemplate, { template: "_placeholder" }>["data"] = {} as Record<string, never>;
void _emailUnionCheck;
assert(true, "Phase 5 (Wave-0 E) — EmailTemplate discriminated union resolves _placeholder data to Record<string, never> (compile-only)");

// Wave-0 F — module barrel side-effect registers mock driver on import (RESEARCH Wave-0 F + T-V10).
// Barrels were already imported at top of file; side-effects ran at import time.
// Verify both registries have the 'mock' entry by checking same-instance caching.
const first = getEmailService();
const second = getEmailService();
assert(first === second, "Phase 5 (Wave-0 F) — importing @/modules/email side-effect registered mock; getEmailService() returns cached same instance");
const uploadFirst = getUploadService();
const uploadSecond = getUploadService();
assert(uploadFirst === uploadSecond, "Phase 5 (Wave-0 F) — importing @/modules/upload side-effect registered mock; getUploadService() returns cached same instance");

// CORRELATION_HEADER constant check — ensures D-34 constants are exported (ADPT-07).
assert(CORRELATION_HEADER === "x-request-id", "Phase 5 (D-34) — CORRELATION_HEADER === 'x-request-id'");
assert(typeof CORRELATION_ID_LENGTH === "number" && CORRELATION_ID_LENGTH === 12, "Phase 5 (D-34) — CORRELATION_ID_LENGTH === 12");

// =============================================================================
// Phase 7 — Forms + Form Fields (D-25 audit invariants, RESEARCH.md Wave 0 gaps)
// =============================================================================

// Wave 0 #1 — equals() treats File by content (name/size/lastModified), not reference,
// and Date by value (getTime()) — Audit Finding 2/6 regression.
const equalsFileA = new File(["a"], "a.png");
const equalsFileB = new File(["b"], "b.png");
assert(equals(equalsFileA, equalsFileB) === false, "Phase 7 (Wave 0 #1, Finding 6) — equals() distingue dos File distintos por contenido");
assert(equals(equalsFileA, equalsFileA) === true, "Phase 7 (Wave 0 #1) — equals() reconoce el mismo File como igual a sí mismo");
const equalsDateA = new Date("2024-01-01");
const equalsDateB = new Date("2024-01-01");
assert(equals(equalsDateA, equalsDateB) === true, "Phase 7 (Wave 0 #1, Finding 2) — equals() compara dos Date iguales por valor (getTime())");

// Wave 0 #2 — distillIssue() traduce ZodIssue → { key, params } (D-14): too_small → min, too_big → max.
const tooSmallParse = z.string().min(2, "forms.min_length").safeParse("a");
assert(tooSmallParse.success === false, "Phase 7 (Wave 0 #2) — z.string().min(2) rechaza un string de 1 char (setup)");
const tooSmallDistilled = tooSmallParse.success ? null : distillIssue(tooSmallParse.error.issues[0]!);
assert(tooSmallDistilled?.key === "forms.min_length" && tooSmallDistilled?.params?.min === 2, "Phase 7 (Wave 0 #2, D-14) — distillIssue(too_small) produce { key: 'forms.min_length', params: { min: 2 } }");

const tooBigParse = z.string().max(2, "forms.max_length").safeParse("abc");
assert(tooBigParse.success === false, "Phase 7 (Wave 0 #2) — z.string().max(2) rechaza un string de 3 chars (setup)");
const tooBigDistilled = tooBigParse.success ? null : distillIssue(tooBigParse.error.issues[0]!);
assert(tooBigDistilled?.key === "forms.max_length" && tooBigDistilled?.params?.max === 2, "Phase 7 (Wave 0 #2, D-14) — distillIssue(too_big) produce { key: 'forms.max_length', params: { max: 2 } }");

// Wave 0 #3 — zodSyncValidator() envuelve un Zod schema como ValidatorFn (D-05).
const requiredValidator = zodSyncValidator(z.string().min(1, "forms.required"));
assert(requiredValidator("", null)?.key === "forms.required", "Phase 7 (Wave 0 #3, D-05) — zodSyncValidator(...)('', null) devuelve { key: 'forms.required' }");
assert(requiredValidator("abc", null) === null, "Phase 7 (Wave 0 #3, D-05) — zodSyncValidator(...)('abc', null) devuelve null (válido)");

// Wave 0 #4 — markAllAsTouched() en un FormObjectControl propaga a un sub-objeto anidado
// (Finding 9 regression: la rama else llamaba por error markAllAsUntouched()).
const nestedSubObject = createObject<{ street: string }>({ street: z.string() });
const nestedRootObject = createObject<{ address: { street: string } }>({ address: nestedSubObject });
assert(nestedSubObject.getState().isAllTouched === false, "Phase 7 (Wave 0 #4, Finding 9) — sub-objeto anidado arranca isAllTouched === false (setup)");
nestedRootObject.getState().markAllAsTouched();
assert(nestedSubObject.getState().isAllTouched === true, "Phase 7 (Wave 0 #4, Finding 9) — root.markAllAsTouched() propaga correctamente a un FormObjectControl anidado (isAllTouched === true)");

// Wave 0 #5 — getFieldConfig() deriva el valor inicial del schema via .default() (D-30).
// Con .default(v) el valor arranca en v; sin .default() cae a null (vacío type-apropiado).
assert(getFieldConfig(z.string().default("hola")).value === "hola", "Phase 7 (Wave 0 #5, D-30) — getFieldConfig(z.string().default('hola')).value === 'hola'");
assert(getFieldConfig(z.string()).value === null, "Phase 7 (Wave 0 #5, D-30) — getFieldConfig(z.string()).value === null (sin .default() cae a null)");

// Wave 0 #6 — getFieldConfig() deriva debounce/async del marcador .meta({debounce}) (D-29).
// debounce != null marca el campo como async → un asyncValidator; sin marcador async, cero.
const debouncedConfig = getFieldConfig(z.string().meta({ debounce: 400 }));
assert(debouncedConfig.debounceMs === 400, "Phase 7 (Wave 0 #6, D-29) — getFieldConfig(...meta({debounce:400})).debounceMs === 400");
assert(debouncedConfig.asyncValidators.length === 1, "Phase 7 (Wave 0 #6, D-29) — .meta({debounce}) marca el campo como async (asyncValidators.length === 1)");
assert(getFieldConfig(z.string()).asyncValidators.length === 0, "Phase 7 (Wave 0 #6, D-29) — un campo sin marcador async NO dispara validación async (asyncValidators.length === 0)");

// Wave 0 #7 — split sync/async via intersección + marcador .meta({async}) (D-28 revisado).
// El motor aplana la intersección y parte los leaves por el marcador: sync instantáneo, async debounced.
// Clave: NINGÚN validador sync se aplica al leaf async, así el safeParse de construcción NO invoca el refine.
let splitRefineCalls = 0;
const splitField = z
	.email("forms.required")
	.and(z.string().refine(async (v) => { splitRefineCalls++; return v !== "taken@x.com"; }, "forms.demo.email_taken").meta({ async: true, debounce: 400 }))
	.default("");
const splitConfig = getFieldConfig(splitField);
assert(splitConfig.validators.length === 1, "Phase 7 (Wave 0 #7, D-28) — split: el leaf sync produce 1 validador sync (validators.length === 1)");
assert(splitConfig.asyncValidators.length === 1, "Phase 7 (Wave 0 #7, D-28) — split: el leaf async marcado produce 1 validador async (asyncValidators.length === 1)");
assert(splitConfig.debounceMs === 400, "Phase 7 (Wave 0 #7, D-28) — split: el debounce viene del .meta() del leaf async (debounceMs === 400)");
// getFieldConfig + validación sync de construcción NO deben invocar el cuerpo del refine async (side-effect en render).
getErrors({ value: splitConfig.value, validators: splitConfig.validators, parent: null });
assert(splitRefineCalls === 0, "Phase 7 (Wave 0 #7, D-28) — split: la construcción (getFieldConfig + getErrors sync) NO invoca el refine async (splitRefineCalls === 0)");
const splitSync = getErrors({ value: "notanemail", validators: splitConfig.validators, parent: null });
assert(splitSync.error?.key === "forms.required" && splitRefineCalls === 0, "Phase 7 (Wave 0 #7, D-28) — split: el formato email valida SYNC/instantáneo sin tocar la async ('notanemail' → forms.required, refine no disparado)");

// Wave 0 #8 — anidamiento Zod-native + jerarquía de defaults object (D-35/D-36).
// Un field z.object/z.array del shape materializa un store anidado; el .default() a nivel objeto
// tiene jerarquía SUPERIOR al .default() por-campo, y los campos ausentes caen al per-field default.
const NestedSchema = z.object({
	name: z.string().default("field-name"),
	address: z.object({ street: z.string().default(""), city: z.string().default("BA") }),
	tags: z.array(z.string().min(1, "forms.required")),
});
const nestedShape = NestedSchema.shape as Record<string, import("zod").ZodType<any>>;
const nested = createObject({ name: nestedShape.name, address: nestedShape.address, tags: nestedShape.tags }, { zodSchema: NestedSchema, defaults: { name: "Nazareno", address: { street: "Calle 1" }, tags: ["a", "b"] } });
const nestedAddress = nested.getState().controls.address.getState();
const nestedTags = nested.getState().controls.tags.getState();
assert("controls" in nestedAddress && !("length" in nestedAddress), "Phase 7 (Wave 0 #8, D-36) — un field z.object materializa un FormObject anidado (tiene .controls, no .length)");
assert("length" in nestedTags, "Phase 7 (Wave 0 #8, D-36) — un field z.array materializa un FormArray anidado (tiene .length)");
assert(JSON.stringify((nested.getState().value as { address: unknown }).address) === JSON.stringify({ street: "Calle 1", city: "BA" }), "Phase 7 (Wave 0 #8, D-35) — object default (address.street='Calle 1') gana sobre per-field; city ausente cae al per-field default 'BA'");
assert((nested.getState().value as { name: string }).name === "Nazareno", "Phase 7 (Wave 0 #8, D-35) — object default siembra el campo raíz (name='Nazareno' gana sobre 'field-name')");
assert(JSON.stringify((nested.getState().value as { tags: unknown }).tags) === JSON.stringify(["a", "b"]), "Phase 7 (Wave 0 #8, D-35) — array default a nivel objeto siembra los items del FormArray anidado (['a','b'])");

// Catalog deltas — namespace forms.* presente en ambos catálogos (11 claves, D-24).
const formsKeys = ["forms.required", "forms.min_length", "forms.max_length", "forms.min", "forms.max", "forms.invalid_type", "forms.async_error", "forms.file.max_size", "forms.file.type", "forms.file.extension", "forms.demo.email_taken"];
for (const key of formsKeys) {
	assert(enKeys.includes(key) && esKeys.includes(key), `Phase 7 — clave i18n '${key}' presente en en.json y es.json`);
}

// =============================================================================
// Phase 7.1 — Forms Hardening & Showcase (SC1/SC2/SC4/SC5)
// =============================================================================

// SC1 — useFormObject/useFormArray son schema-only: perdieron el segundo parámetro `opt`
// (revierte D-30 para useFormArray). useFormControl es la única excepción (D-27, resuelto por contexto/controller).
const useFormArraySrc = await readFile("src/modules/forms/hooks/use-form-array.ts", "utf8");
assert(!useFormArraySrc.includes("UseFormArrayProps"), "Phase 7.1 (SC1) — use-form-array.ts ya no declara el tipo UseFormArrayProps");
assert(!useFormArraySrc.includes("opt.initial"), "Phase 7.1 (SC1) — use-form-array.ts ya no lee opt.initial (prellenado runtime vía .default() a nivel array, D-35)");
const useFormObjectSrc = await readFile("src/modules/forms/hooks/use-form-object.ts", "utf8");
assert(!useFormObjectSrc.includes("UseFormObjectProps"), "Phase 7.1 (SC1) — use-form-object.ts ya no declara el tipo UseFormObjectProps");

// SC2 — FormArray.move/swap construyen una referencia nueva (newControls) y reindexan cada
// control, en vez de mutar `controls` in place (bug de reactividad useShallow, ver 07.1-01).
const arrayContextSrc = await readFile("src/modules/forms/contexts/array.ts", "utf8");
assert(!arrayContextSrc.includes("controls.splice(to, 0, controls.splice(from, 1)[0])"), "Phase 7.1 (SC2) — array.ts ya no mutan `controls` in place con el splice-in-splice buggy");
assert(arrayContextSrc.includes("newControls.forEach((control, index) => control.setState({ name: index }))"), "Phase 7.1 (SC2) — array.ts reindexa cada control's name tras move/swap sobre `newControls`");

// SC5 — los seis mutadores imperativos de validators (sync + async) fueron removidos de functions/control.ts
// (cero consumidores repo-wide); el motor read-only validators/asyncValidators (D-06) sigue intacto.
assert(
	!("addValidators" in formsControlFns) &&
		!("removeValidators" in formsControlFns) &&
		!("clearValidators" in formsControlFns) &&
		!("addAsyncValidators" in formsControlFns) &&
		!("removeAsyncValidators" in formsControlFns) &&
		!("clearAsyncValidators" in formsControlFns),
	"Phase 7.1 (SC5) — functions/control.ts ya no exporta los seis mutadores imperativos de validators",
);

// SC4 — la ruta dev-only dedicada /showcase/form existe (separada del /showcase de UI primitives).
assert(existsSync("src/app/(dev)/showcase/form/page.tsx"), "Phase 7.1 (SC4) — src/app/(dev)/showcase/form/page.tsx existe");

// ─── Phase 07.2: reactive root-level validation ──────────────────────────────────────────────
// Las constraints de nivel raíz (array `.min/.max/.length/.refine`, object `.refine/.superRefine`)
// se reflejan en isValid/formError en vivo, no solo en el submit gate de <Form>.
const rootEl = z.string().min(1, "forms.required").default("");
const emptyMinArray = createArray(rootEl, { initial: [], rootSchema: z.array(rootEl).min(1, "forms.min") });
assert(emptyMinArray.getState().isValid === false, "Phase 07.2 — array vacío con .min(1) es isValid=false en vivo");
assert(emptyMinArray.getState().formError?.key === "forms.min", "Phase 07.2 — array vacío con .min(1) expone formError con clave i18n");
const filledMinArray = createArray(rootEl, { initial: ["a"], rootSchema: z.array(rootEl).min(1, "forms.min") });
assert(filledMinArray.getState().isValid === true && filledMinArray.getState().formError === null, "Phase 07.2 — array con el mínimo alcanzado es isValid=true, formError=null");
const noRootArray = createArray(rootEl, { initial: [], rootSchema: z.array(rootEl) });
assert(noRootArray.getState().isValid === true && noRootArray.getState().formError === null, "Phase 07.2 — array sin constraint raíz queda válido vacío (no regresión)");

const refineShape = { a: z.string().default(""), b: z.string().default("") };
const refineSchema = z.object(refineShape).refine((v) => v.a === v.b, "forms.mismatch");
const mismatchObj = createObject(refineShape, { zodSchema: refineSchema, defaults: { a: "x", b: "y" } });
assert(mismatchObj.getState().isValid === false && mismatchObj.getState().formError?.key === "forms.mismatch", "Phase 07.2 — object .refine cross-field fallando es isValid=false + formError en vivo");
const matchObj = createObject(refineShape, { zodSchema: refineSchema, defaults: { a: "x", b: "x" } });
assert(matchObj.getState().isValid === true && matchObj.getState().formError === null, "Phase 07.2 — object .refine cross-field pasando es isValid=true, formError=null");

// =============================================================================
// Phase 1 — Admin Auth Hardening (AUTH-02, AUTH-03)
// =============================================================================
// Nota: estos asserts requieren SESSION_SECRET en el environment. Si falta,
// getSecretKey() (jwt.ts) throwea SESSION_SECRET_REQUIRED — comportamiento
// fail-loud intencional, no un bug del script (RESEARCH Pitfall 5).

// hashPassword/verifyPassword round-trip + rechazo de password incorrecta (AUTH-02).
const authHash = await hashPassword("12345");
assert(authHash.startsWith("$argon2id$"), "Phase 1 (AUTH-02) — hashPassword produce un PHC string Argon2id ('$argon2id$' prefix)");
assert(await verifyPassword(authHash, "12345") === true, "Phase 1 (AUTH-02) — verifyPassword acepta la password correcta");
assert(await verifyPassword(authHash, "wrong") === false, "Phase 1 (AUTH-02) — verifyPassword rechaza una password incorrecta");

// DUMMY_HASH — anti-enumeration safety net (T-01-05): DEBE parsear limpio y resolver false,
// nunca throwear (un literal malformado convertiría "email desconocido" en un 500 en signIn).
assert(DUMMY_HASH.startsWith("$argon2id$"), "Phase 1 (T-01-05) — DUMMY_HASH es un PHC string Argon2id válido");
let dummyVerifyThrew = false;
let dummyVerifyResult: boolean | null = null;
try {
	dummyVerifyResult = await verifyPassword(DUMMY_HASH, "anything");
} catch {
	dummyVerifyThrew = true;
}
assert(dummyVerifyThrew === false, "Phase 1 (T-01-05) — verifyPassword(DUMMY_HASH, x) NUNCA throwea");
assert(dummyVerifyResult === false, "Phase 1 (T-01-05) — verifyPassword(DUMMY_HASH, 'anything') resuelve false");

// signSessionToken/verifySessionToken round-trip (AUTH-03).
const authToken = await signSessionToken("u1");
assert(authToken.split(".").length === 3, "Phase 1 (AUTH-03) — signSessionToken produce un JWT compacto (3 segmentos base64url)");
const authPayload = await verifySessionToken(authToken);
assert(authPayload?.type === "auth" && authPayload?.userId === "u1", "Phase 1 (AUTH-03) — verifySessionToken(signSessionToken('u1')) round-trips a { type: 'auth', userId: 'u1' }");

// verifySessionToken → null para garbage / wrong-secret / expired (nunca throwea, nunca autentica).
assert(await verifySessionToken("garbage") === null, "Phase 1 (AUTH-03) — verifySessionToken('garbage') === null (compact JWS inválido)");

const wrongSecretToken = await new SignJWT({ type: "auth" })
	.setProtectedHeader({ alg: "HS256" })
	.setSubject("u1")
	.setIssuedAt()
	.setExpirationTime(Math.floor(Date.now() / 1000) + 60)
	.sign(new TextEncoder().encode("a-completely-different-secret-at-least-32-bytes-long"));
assert(await verifySessionToken(wrongSecretToken) === null, "Phase 1 (AUTH-03, T-01-02) — verifySessionToken rechaza un token firmado con un secret distinto");

const expiredToken = await new SignJWT({ type: "auth" })
	.setProtectedHeader({ alg: "HS256" })
	.setSubject("u1")
	.setIssuedAt()
	.setExpirationTime(Math.floor(Date.now() / 1000) - 60)
	.sign(new TextEncoder().encode(SESSION_SECRET ?? ""));
assert(await verifySessionToken(expiredToken) === null, "Phase 1 (AUTH-03, T-01-03) — verifySessionToken rechaza un token con exp en el pasado");

// Catalog deltas — las dos nuevas claves i18n de Phase 1 están en ambos catálogos.
assert(enKeys.includes("auth.session_secret_required") && esKeys.includes("auth.session_secret_required"), "Phase 1 — clave i18n auth.session_secret_required presente en en.json y es.json");
assert(enKeys.includes("auth.user_inactive") && esKeys.includes("auth.user_inactive"), "Phase 1 — clave i18n auth.user_inactive presente en en.json y es.json");

logger.info("All foundations checks passed.");
process.exit(0);
