"use client";
import { useState } from "react";
import { createSessionStore, SessionStoreContext } from "../store/session";
import { User } from "../types/user";

export type SessionProviderProps = {
	user: User | null;
	token: string | null;
	children: React.ReactNode;
};

export const SessionProvider = ({ user, token, children }: SessionProviderProps) => {
	// Lazy init con `useState`: el store se crea UNA sola vez por provider, sin
	// leer `.current` durante render (regla `react-hooks/refs`). Reemplaza el
	// patrón previo de `useRef + if (!ref.current)` que React 19 / React
	// Compiler marca como acceso a ref durante render.
	const [session] = useState(() => createSessionStore({ user, token }));

	return <SessionStoreContext.Provider value={session}>{children}</SessionStoreContext.Provider>;
};
