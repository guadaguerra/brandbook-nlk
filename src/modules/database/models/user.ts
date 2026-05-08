import { DBUser } from "../types/user";

export const UserModel: DBUser[] = [
    { id: 1, uid: "1", createdAt: new Date(), updatedAt: new Date(), deletedAt: null, isEnabled: true, name: "Joe Doe", email: "joe.doe@example.com", password: "12345", avatar: null },
    { id: 2, uid: "2", createdAt: new Date(), updatedAt: new Date(), deletedAt: null, isEnabled: true, name: "Jane Doe", email: "jane.doe@example.com", password: "12345", avatar: null },
]