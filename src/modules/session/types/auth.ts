import { User } from "./user";

export type Auth = {
	user: User;
};

export type AuthPayload = {
	type: "auth";
	userId: string;
};