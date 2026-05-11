export const NODE_ENV = process.env.NODE_ENV;
export const APP_NAME = process.env.NEXT_PUBLIC_APP_NAME || "_template";

// Stubs declarados en Phase 1 (D-14) — consumidos por phases siguientes.
// Mismo shape que NODE_ENV/APP_NAME: read directo de process.env, sin validation ni throw.
// La fase consumidora decide si agregar default o throw cuando se vuelva load-bearing.
export const MONGODB_URI = process.env.MONGODB_URI; // Phase 2 (DB-06)
export const SESSION_SECRET = process.env.SESSION_SECRET; // Phase 8 (AUTH-10)
export const EMAIL_DRIVER = process.env.EMAIL_DRIVER; // Phase 5 (ADPT-02)
export const UPLOAD_DRIVER = process.env.UPLOAD_DRIVER; // Phase 5 (ADPT-04)
export const THEME_STORAGE = process.env.THEME_STORAGE; // Phase 4 (THEME-05)
