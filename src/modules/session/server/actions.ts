"use server";
import { cookies } from "next/headers";
import { SESSION_EXPIRES_IN, SESSION_STORAGE } from "@/constants";
import { NODE_ENV } from "@/constants/environments";
import { db } from "@/modules/database";
import { connect } from "@/modules/database/connect";
import type { DBUser } from "@/modules/database/users/types";
import { Exception } from "@/services/exception";
import { Logger } from "@/services/logger";
import { safe } from "@/services/safe";
import { validate } from "@/services/validate";
import { Auth } from "../types/auth";
import { signSessionToken } from "./jwt";
import { DUMMY_HASH, verifyPassword } from "./password";
import { ForgotPasswordBody, ResetPasswordBody, SignInBody } from "./validator";

const logger = new Logger("session/actions");

export const signIn = safe(async (body: SignInBody): Promise<Auth> => {
	try {
		await connect();

		const [error, data] = await validate(SignInBody, body);
		if (error) throw error;
		const { email, password } = data;

		const user = await db.Users.findOne({ email }).lean<DBUser>();

		// Anti-enumeration (T-02-01): SIEMPRE se corre un verify, incluso cuando el email no
		// existe (contra el DUMMY_HASH compartido de ./password), para que "email desconocido"
		// y "password incorrecta" tomen el mismo tiempo de respuesta.
		const isValid = user ? await verifyPassword(user.password, password) : await verifyPassword(DUMMY_HASH, password);
		if (!user || !isValid) throw new Exception("WRONG_CREDENTIALS", 401, { message: "auth.wrong_credentials" });
		if (!user.isEnabled) throw new Exception("USER_INACTIVE", 403, { message: "auth.user_inactive" });

		const token = await signSessionToken(user.uid);

		const cookieStore = await cookies();
		/**
		 * Postura de seguridad del cookie write — mirror exacto de theme/server/actions.ts.
		 * httpOnly: true corta lectura desde JS (T-02-05, XSS). secure derivado de NODE_ENV
		 * fuerza HTTPS-only en prod. sameSite lax es el default correcto para navegación
		 * top-level. maxAge quiere SEGUNDOS — SESSION_EXPIRES_IN está en milisegundos.
		 */
		cookieStore.set(SESSION_STORAGE, token, {
			maxAge: SESSION_EXPIRES_IN / 1000,
			httpOnly: true,
			secure: NODE_ENV === "production",
			sameSite: "lax",
			path: "/",
		});

		// D-11: el cliente solo ve `user` — el JWT crudo nunca se devuelve en el payload.
		return { user };
	} catch (error) {
		if (Exception.isException(error)) throw error;
		logger.error("unexpected error in sign in", error);
		throw new Exception();
	}
});

export const signOut = safe(async () => {
	try {
		// D-05: sign-out stateless — solo borra la cookie, sin lookup/estado server-side.
		const cookieStore = await cookies();
		cookieStore.delete(SESSION_STORAGE);
		return null;
	} catch (error) {
		if (Exception.isException(error)) throw error;
		logger.error("unexpected error in sign out", error);
		throw new Exception();
	}
});

export const forgotPassword = safe(async (body: ForgotPasswordBody) => {
	try {
		const [error, data] = await validate(ForgotPasswordBody, body);
		if (error) throw error;

		// TODO(EMAIL_DRIVER phase): enviar email con reset token una vez que el adapter
		// EMAIL_DRIVER esté registrado (D-03 — diferido, fuera de Phase 1).

		return data;
	} catch (error) {
		if (Exception.isException(error)) throw error;
		logger.error("unexpected error in forgot password", error);
		throw new Exception();
	}
});

export const resetPassword = safe(async (body: ResetPasswordBody) => {
	try {
		const [error, data] = await validate(ResetPasswordBody, body);
		if (error) throw error;

		// TODO(EMAIL_DRIVER phase): validar reset token + hashear nueva password una vez que
		// el adapter EMAIL_DRIVER esté registrado (D-03 — diferido, fuera de Phase 1).

		return data;
	} catch (error) {
		if (Exception.isException(error)) throw error;
		logger.error("unexpected error in reset password", error);
		throw new Exception();
	}
});
