import { User } from "./user";

export type Auth = {
    user: User,
    token: string,
    expiresAt: Date,
}

export type AuthPayload = {
    type: "auth"
    userId: string
}