"use server";

import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { LOCALE_COOKIE, LOCALE_COOKIE_MAX_AGE } from "@/constants";
import { NODE_ENV } from "@/constants/environments";
import { db } from "@/modules/database";
import { connect } from "@/modules/database/connect";
import { authorization } from "@/modules/session/server/queries";
import { Exception } from "@/services/exception";
import { Logger } from "@/services/logger";
import { safe } from "@/services/safe";
import { validate } from "@/services/validate";
import { SetLocaleBody } from "./validator";

const logger = new Logger("intl/actions");

export const setLocale = safe(async (body: SetLocaleBody) => {
	try {
		const [error, data] = await validate(SetLocaleBody, body);
		if (error) throw error;

		const cookieStore = await cookies();
		cookieStore.set(LOCALE_COOKIE, data.locale, {
			maxAge: LOCALE_COOKIE_MAX_AGE,
			httpOnly: false,
			// WR-04 fix: Next 16 NO setea Secure auto basado en NODE_ENV. En prod
			// HTTPS-only forzamos secure; en dev sobre localhost HTTP queda false.
			secure: NODE_ENV === "production",
			sameSite: "lax",
			path: "/",
		});

		// Opportunistic sync: si hay session activa, persiste user.preferences.locale en DB.
		// `auth.userId` mapea al `uid` del User (current AuthPayload mock; Phase 8 lo
		// poblará real). El branch NO entra en Phase 3 (authorization() mock devuelve null).
		const [authError, auth] = await authorization();
		if (!authError && auth) {
			// CR-02 fix: connect() antes de tocar `db` — invariant Phase 2 "connect-before-DB".
			// Dormant en Phase 3 (auth null), pero Phase 8 active este branch y la falta de
			// connect explotaba en runtime sin warning previo.
			await connect();
			// Dot-notation atomic field operator (D-50): escribe SOLO preferences.locale sin
			// clobberear preferences.theme. NUNCA usar `{ preferences: { locale: ... } }` —
			// eso reemplazaría el subdoc completo y mataría un setTheme concurrente.
			await db.Users.findOneAndUpdate({ uid: auth.userId }, { "preferences.locale": data.locale });
		}

		revalidatePath("/", "layout");

		return { locale: data.locale };
	} catch (error) {
		if (Exception.isException(error)) throw error;
		logger.error("unexpected error in set locale", error);
		throw new Exception();
	}
});
