"use server";
import { SESSION_EXPIRES_IN } from "@/constants";
import { db } from "@/modules/database";
import { connect } from "@/modules/database/connect";
import type { DBUser } from "@/modules/database/users/types";
import { Exception } from "@/services/exception";
import { Logger } from "@/services/logger";
import { safe } from "@/services/safe";
import { validate } from "@/services/validate";
import { Auth } from "../types/auth";
import { ForgotPasswordBody, ResetPasswordBody, SignInBody, SignUpBody } from "./validator";

const logger = new Logger("session/actions");

export const signIn = safe(async (body: SignInBody): Promise<Auth> => {
	try {
		await connect();

		const [error, data] = await validate(SignInBody, body);
		if (error) throw error;
		const { email, password } = data;

		const user = await db.Users.findOne({ email }).lean<DBUser>();
		if (!user) throw new Exception("WRONG_CREDENTIALS", 401, { message: "auth.wrong_credentials" });
		if (user.password !== password) throw new Exception("WRONG_CREDENTIALS", 401, { message: "auth.wrong_credentials" });

		const token = crypto.randomUUID();
		return { user, token, expiresAt: new Date(Date.now() + SESSION_EXPIRES_IN) };
	} catch (error) {
		if (Exception.isException(error)) throw error;
		logger.error("unexpected error in sign in", error);
		throw new Exception();
	}
});

export const signUp = safe(async (body: SignUpBody): Promise<Auth> => {
	try {
		await connect();

		const [error, data] = await validate(SignUpBody, body);
		if (error) throw error;
		const { email } = data;

		const userExists = Boolean(await db.Users.exists({ email }));
		if (userExists) throw new Exception("USER_EXISTS", 409, { message: "auth.user_exists" });

		// CR-01 fix: .toJSON() invoca el schema transform que strippea password/__v/_id.
		// Sin esto, Mongoose Document.toString() (via inspect()) leakea el password plaintext al cliente
		// cuando safe() lo serializa.
		const userDoc = await db.Users.create({
			name: data.name,
			email: data.email,
			password: data.password,
		});
		const user = userDoc.toJSON() as DBUser;

		const token = crypto.randomUUID();
		return { user, token, expiresAt: new Date(Date.now() + SESSION_EXPIRES_IN) };
	} catch (error) {
		if (Exception.isException(error)) throw error;
		logger.error("unexpected error in sign up", error);
		throw new Exception();
	}
});

export const signOut = safe(async () => {
	try {
		// Add logic sign out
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

		// Add logic forgot password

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

		// Add logic reset password

		return data;
	} catch (error) {
		if (Exception.isException(error)) throw error;
		logger.error("unexpected error in reset password", error);
		throw new Exception();
	}
});
