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
		cookieStore.set(THEME_STORAGE, data.theme, {
			maxAge: THEME_STORAGE_MAX_AGE,
			// D-31: httpOnly false intencional — el inline <ThemeScript /> de Plan 05
			// lee la cookie client-side via document.cookie para evitar FOUC.
			httpOnly: false,
			// Mirror intl WR-04: Next 16 NO setea Secure auto basado en NODE_ENV. En prod
			// HTTPS-only forzamos secure; en dev sobre localhost HTTP queda false.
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
