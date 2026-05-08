"use server";
import { Exception } from "@/services/exception";
import { Logger } from "@/services/logger";
import { safe } from "@/services/safe";
import { Auth, AuthPayload } from "../types/auth";

const logger = new Logger("session/query");

export const authorization = safe(async (): Promise<AuthPayload | null> => {
	try {
		return null;
	} catch (error) {
		if (Exception.isException(error)) throw error;
		logger.error("unexpected error in authorization", error);
		throw new Exception();
	}
});

export const getSession = safe(async (): Promise<Auth | null> => {
	try {
		// Add logic get session

		return null;
	} catch (error) {
		if (Exception.isException(error)) throw error;
		logger.error("unexpected error in get session", error);
		throw new Exception();
	}
});
