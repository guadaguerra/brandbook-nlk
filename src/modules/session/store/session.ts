"use client";
import { Exception } from "@/services/exception";
import { createContext } from "react";
import { createStore } from "zustand";
import { signIn, signOut, signUp } from "../server/actions";
import { SignInBody, SignUpBody } from "../server/validator";
import { User } from "../types/user";

export type SessionState = {
	user: User | null;
	token: string | null;
};

export type SessionActions = {
	signIn: (body: SignInBody) => Promise<void>;
	signUp: (body: SignUpBody) => Promise<void>;
	signOut: () => Promise<void>;
	updateUser: (user: Partial<User>) => Promise<void>;
};

export const createSessionStore = ({ user, token }: SessionState) => {
	return createStore<SessionState & SessionActions>()((set, get) => ({
		user,
		token,
		signIn: async (body: SignInBody) => {
			const [error, data] = await signIn(body);
			if (error) throw error;

			set({ user: data.user, token: data.token });
		},
		signUp: async (body: SignUpBody) => {
			const [error, data] = await signUp(body);
			if (error) throw error;

			set({ user: data.user, token: data.token });
		},
		signOut: async () => {
			const [error] = await signOut();
			if (error) throw error;

			set({ user: null, token: null });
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
