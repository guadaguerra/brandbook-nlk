"use client";
import { use } from "react";
import { useStore } from "zustand";
import { SessionStoreContext } from "../store/session";

export const useAuth = () => {
	const session = use(SessionStoreContext);
	if (!session) throw new Error("useAuth must be used within a SessionProvider");

	const isAuth = useStore(session, (state) => state.user !== null);
	const signIn = useStore(session, (state) => state.signIn);
	const signOut = useStore(session, (state) => state.signOut);

	return {
		isAuth,
		signIn,
		signOut,
	};
};
