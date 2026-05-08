"use client";
import { useRef } from "react";
import { createSessionStore, SessionStore, SessionStoreContext } from "../store/session";
import { User } from "../types/user";

export type SessionProviderProps = {
	user: User | null;
	token: string | null;
	children: React.ReactNode;
};

export const SessionProvider = ({ user, token, children }: SessionProviderProps) => {
	const sessionRef = useRef<SessionStore>(null);
	if (!sessionRef.current) sessionRef.current = createSessionStore({ user, token });

	return <SessionStoreContext.Provider value={sessionRef.current}>{children}</SessionStoreContext.Provider>;
};
