"use server";

import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { LOCALE_COOKIE, LOCALE_COOKIE_MAX_AGE } from "@/constants";
import { db } from "@/modules/database";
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
			sameSite: "lax",
			path: "/",
		});

		// Opportunistic sync: si hay session activa, persiste user.locale en DB.
		// `auth.userId` mapea al `uid` del User (current AuthPayload mock; Phase 8 lo
		// poblará real). El branch NO entra en Phase 3 (authorization() mock devuelve null).
		const [authError, auth] = await authorization();
		if (!authError && auth) {
			await db.Users.findOneAndUpdate({ uid: auth.userId }, { locale: data.locale });
		}

		revalidatePath("/", "layout");

		return { locale: data.locale };
	} catch (error) {
		if (Exception.isException(error)) throw error;
		logger.error("unexpected error in set locale", error);
		throw new Exception();
	}
});
