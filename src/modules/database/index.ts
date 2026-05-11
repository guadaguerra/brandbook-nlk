import { UserModel } from "./models/user";

export enum DBCollection {
	USERS = "users",
}

export const db = {
	Users: UserModel,
};
