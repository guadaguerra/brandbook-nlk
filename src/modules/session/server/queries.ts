"use server";
import { SESSION_STORAGE } from "@/constants";
import { Exception } from "@/services/exception";
import { Logger } from "@/services/logger";
import { safe } from "@/services/safe";
import { cookies } from "next/headers";
import { Auth, AuthPayload } from "../types/auth";

const logger = new Logger("session/query");

export const authorization = safe(async (): Promise<AuthPayload | null> => {
	const cookieStore = await cookies();

	try {
		const token = cookieStore.get(SESSION_STORAGE)?.value;
		if (!token) return null;

		// Add logic get session

		return null;
	} catch (error) {
		if (Exception.isException(error)) throw error;
		logger.error("unexpected error in authorization", error);
		throw new Exception();
	}
});

export const getSession = safe(async (): Promise<Auth | null> => {
	const authPayload = await authorization();
	try {
		if (!authPayload) return null;
		// Add logic get session

		return null;
	} catch (error) {
		if (Exception.isException(error)) throw error;
		logger.error("unexpected error in get session", error);
		throw new Exception();
	}
});
