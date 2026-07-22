"use server";
import { cookies } from "next/headers";
import { SESSION_STORAGE } from "@/constants";
import { db } from "@/modules/database";
import { connect } from "@/modules/database/connect";
import type { DBUser } from "@/modules/database/users/types";
import { Exception } from "@/services/exception";
import { Logger } from "@/services/logger";
import { safe } from "@/services/safe";
import { Auth, AuthPayload } from "../types/auth";
import { verifySessionToken } from "./jwt";

const logger = new Logger("session/query");

export const authorization = safe(async (): Promise<AuthPayload | null> => {
	try {
		// Read-only (Pitfall 1/T-02-07): NUNCA se escribe la cookie de sesión acá — Next 16 prohíbe
		// escribir cookies durante el render de Server Components y authorization()/getSession()
		// corren en esa ruta (<Session> del root layout). La renovación sliding vive en
		// src/proxy.ts (D-10, Plan 01-03).
		const cookieStore = await cookies();
		const token = cookieStore.get(SESSION_STORAGE)?.value;
		if (!token) return null;

		return await verifySessionToken(token); // null en missing/invalid/expired — nunca throwea para ese caso
	} catch (error) {
		if (Exception.isException(error)) throw error;
		logger.error("unexpected error in authorization", error);
		throw new Exception();
	}
});

export const getSession = safe(async (): Promise<Auth | null> => {
	const [authError, authPayload] = await authorization();
	try {
		if (authError || !authPayload) return null;

		await connect();
		const user = await db.Users.findOne({ uid: authPayload.userId }).lean<DBUser>();
		if (!user) return null;

		return { user };
	} catch (error) {
		if (Exception.isException(error)) throw error;
		logger.error("unexpected error in get session", error);
		throw new Exception();
	}
});
