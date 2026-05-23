"use server";
import { SESSION_EXPIRES_IN } from "@/constants";
import { db } from "@/modules/database";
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
		const [error, data] = await validate(SignInBody, body);
		if (error) throw error;
		const { email, password } = data;

		// @ts-expect-error — fixed by plan 02-09 (Mongoose async migration)
		const user = db.Users.find((user) => user.email === email);
		if (!user) throw new Exception("WRONG_CREDENTIALS", 401, { message: "auth.wrong_credentials" });
		// @ts-expect-error — fixed by plan 02-09 (Mongoose async migration)
		if (user.password !== password) throw new Exception("WRONG_CREDENTIALS", 401, { message: "auth.wrong_credentials" });

		const token = crypto.randomUUID();
		// @ts-expect-error — fixed by plan 02-09 (Mongoose async migration)
		return { user, token, expiresAt: new Date(Date.now() + SESSION_EXPIRES_IN) };
	} catch (error) {
		if (Exception.isException(error)) throw error;
		logger.error("unexpected error in sign in", error);
		throw new Exception();
	}
});

export const signUp = safe(async (body: SignUpBody): Promise<Auth> => {
	try {
		const [error, data] = await validate(SignUpBody, body);
		if (error) throw error;
		const { email } = data;

		// Add logic sign up
		// @ts-expect-error — fixed by plan 02-09 (Mongoose async migration)
		const userExists = db.Users.some((user) => user.email === email);
		if (userExists) throw new Exception("USER_EXISTS", 409, { message: "auth.user_exists" });

		// @ts-expect-error — fixed by plan 02-09 (Mongoose async migration)
		const user: DBUser = {
			id: db.Users.length + 1,
			uid: (db.Users.length + 1).toString(),
			createdAt: new Date(),
			updatedAt: new Date(),
			name: data.name,
			email: data.email,
			password: data.password,
			isEnabled: true,
			deletedAt: null,
			avatar: null,
		};
		// @ts-expect-error — fixed by plan 02-09 (Mongoose async migration)
		db.Users.push(user);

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
