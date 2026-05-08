"use client";
import { use } from "react";
import { useStore } from "zustand";
import { SessionStoreContext } from "../store/session";

export const useAuth = () => {
	const session = use(SessionStoreContext);
	if (!session) throw new Error("useAuth must be used within a SessionProvider");

	const isAuth = useStore(session, (state) => state.user !== null && state.token !== null);
	const signIn = useStore(session, (state) => state.signIn);
	const signUp = useStore(session, (state) => state.signUp);
	const signOut = useStore(session, (state) => state.signOut);

	return {
		isAuth,
		signIn,
		signUp,
		signOut,
	};
};
