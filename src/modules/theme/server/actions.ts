"use server";

import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { THEME_STORAGE, THEME_STORAGE_MAX_AGE } from "@/constants";
import { NODE_ENV } from "@/constants/environments";
import { db } from "@/modules/database";
import { connect } from "@/modules/database/connect";
import { authorization } from "@/modules/session/server/queries";
import { Exception } from "@/services/exception";
import { Logger } from "@/services/logger";
import { safe } from "@/services/safe";
import { validate } from "@/services/validate";
import { SetThemeBody } from "./validator";

const logger = new Logger("theme/actions");

export const setTheme = safe(async (body: SetThemeBody) => {
	try {
		const [error, data] = await validate(SetThemeBody, body);
		if (error) throw error;

		const cookieStore = await cookies();
		/**
		 * Postura de seguridad del cookie write (WR-05 — consolidación de los cuatro knobs).
		 *
		 * - `httpOnly: false` — Intencional. El inline `<ThemeScript />` lee `document.cookie`
		 *   client-side antes del primer paint para resolver `theme === "system"` via
		 *   `matchMedia` y evitar FOUC (D-31). Un cookie httpOnly no es legible desde JS,
		 *   rompería ese contrato. El valor es un enum estricto (`SetThemeBody`), no input
		 *   libre — el reader client-side no consume contenido untrusted.
		 * - `sameSite: "lax"` — Default correcto para una preferencia UI top-level. Next 16
		 *   ya cubre CSRF a nivel server action (origin + action-signature verification);
		 *   `strict` rompería el toggle sobre cross-origin top-level navigation (deep links
		 *   externos). La defensa CSRF vive en la action signature, no en la cookie.
		 * - `secure: NODE_ENV === "production"` — Forza HTTPS-only en deploy productivo;
		 *   en dev sobre localhost HTTP queda false a propósito para que el toggle funcione
		 *   sin proxy TLS. Next 16 NO deriva Secure automático del entorno (mirror intl WR-04).
		 * - `domain` omitido — Scope al host actual. Correcto para v1 (sin layout multi-
		 *   subdomain). Si un consumer monta `*.app.example.com`, deberá pasar
		 *   `domain: ".example.com"` desde una capa de override; v1 no expone ese knob.
		 */
		cookieStore.set(THEME_STORAGE, data.theme, {
			maxAge: THEME_STORAGE_MAX_AGE,
			httpOnly: false,
			secure: NODE_ENV === "production",
			sameSite: "lax",
			path: "/",
		});

		// Opportunistic sync: si hay session activa, persiste user.preferences.theme en DB.
		// Dormant en Phase 4 (auth mock devuelve null); Phase 8 activa este branch.
		const [authError, auth] = await authorization();
		if (!authError && auth) {
			// CR-02 invariant: connect() antes de tocar `db` (Phase 2 connect-before-DB).
			await connect();
			// D-31.3: dot-notation evita clobber del subdoc `preferences.locale`
			// (Mongo $set atomic field operator). `{ preferences: { theme } }` reemplazaría
			// el subdoc entero; `{ theme }` no targetea el path nested.
			await db.Users.findOneAndUpdate({ uid: auth.userId }, { "preferences.theme": data.theme });
		}

		// D-31.4: invalida cache del root layout para que la próxima navegación re-renderice
		// `<html data-theme>` con el nuevo valor server-side (defensa en profundidad junto al
		// cookie write client-side).
		revalidatePath("/", "layout");

		return { theme: data.theme };
	} catch (error) {
		if (Exception.isException(error)) throw error;
		logger.error("unexpected error in set theme", error);
		throw new Exception();
	}
});
