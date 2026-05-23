import type { DBUser } from "@/modules/database/users/types";

export type User = Omit<DBUser, "password">;