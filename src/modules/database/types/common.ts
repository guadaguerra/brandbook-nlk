export type CommonID = {
    /** ID autoincremental autogenerado por la base de datos  */
    id: number
    /** UID autogenerado por la base de datos */
    uid: string;
}

export type CommonMetadata = {
    /** Fecha de creación */
    createdAt: Date;
    /** Fecha de última actualización */
    updatedAt: Date | null;
    /** Fecha de eliminación */
    deletedAt: Date | null;
}

export type CommonEnable = {
    /** Estado de habilitación */
    isEnabled: boolean;
}
