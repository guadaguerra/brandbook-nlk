"use client";
import { use } from "react";
import { useStore } from "zustand";
import { SessionStoreContext } from "../store/session";

export const useUser = () => {
	const session = use(SessionStoreContext);
	if (!session) throw new Error("useUser must be used within a SessionProvider");

	const user = useStore(session, (state) => state.user);
	const updateUser = useStore(session, (state) => state.updateUser);

	if (!user) throw new Error("useUser should be used when the user is authenticated.");

	return {
		user,
		updateUser,
	};
};
