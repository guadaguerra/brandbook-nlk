"use client";
import { Exception } from "@/services/exception";
import { createContext } from "react";
import { createStore } from "zustand";
import { signIn, signOut } from "../server/actions";
import { SignInBody } from "../server/validator";
import { User } from "../types/user";

export type SessionState = {
	user: User | null;
};

export type SessionActions = {
	signIn: (body: SignInBody) => Promise<void>;
	signOut: () => Promise<void>;
	updateUser: (user: Partial<User>) => Promise<void>;
};

// W#4 (Phase 5 flag): este store se instancia UNA sola vez por SessionProvider (lazy init,
// ver components/session-provider.tsx) y NO se resincroniza tras login vía router.refresh() —
// el initializer no vuelve a correr cuando cambia el prop `user`. Inofensivo en Phase 1: el
// gate de /admin y toda lectura pasan por getSession() server-side, ninguna UI depende de que
// useAuth()/useUser() reflejen el user recién logueado. Fix real diferido a Phase 5.
export const createSessionStore = ({ user }: SessionState) => {
	return createStore<SessionState & SessionActions>()((set, get) => ({
		user,
		signIn: async (body: SignInBody) => {
			const [error, data] = await signIn(body);
			if (error) throw error;

			set({ user: data.user });
		},
		signOut: async () => {
			const [error] = await signOut();
			if (error) throw error;

			set({ user: null });
		},
		updateUser: async (updateData: Partial<User>) => {
			const { user } = get();
			if (!user) throw new Exception("USER_NOT_FOUND", 404);

			set({ user: { ...user, ...updateData } });
		},
	}));
};

export type SessionStore = ReturnType<typeof createSessionStore>;

export const SessionStoreContext = createContext<SessionStore | null>(null);
