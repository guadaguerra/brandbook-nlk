import { DBUser } from "@/modules/database/types/user"

export type User = Omit<DBUser, "password">