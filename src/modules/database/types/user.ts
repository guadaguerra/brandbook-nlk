import { CommonEnable, CommonID, CommonMetadata } from "./common"

export type DBUser = CommonID & CommonMetadata & CommonEnable & {
    /** Nombre del usuario */
    name: string
    /** Email del usuario */
    email: string
    /** Password hasheada */
    password: string
    /** url de la imagen de perfil */
    avatar: string | null
}