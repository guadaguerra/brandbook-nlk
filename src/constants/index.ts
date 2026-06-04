import { APP_NAME } from "./environments";

export const SESSION_STORAGE = `${APP_NAME}:auth:token`;
export const SESSION_EXPIRES_IN = 1000 * 60 * 60 * 24 * 7; // 7 días en milisegundos

export const LOCALE_COOKIE = `${APP_NAME}:locale`;
export const LOCALE_COOKIE_MAX_AGE = 60 * 60 * 24 * 365; // 1 año en segundos

export const THEME_STORAGE = `${APP_NAME}:theme`;
export const THEME_STORAGE_MAX_AGE = 60 * 60 * 24 * 365; // 1 año en segundos

// Phase 5 (D-34) — correlation-id header + id length. Static literals, no env.
export const CORRELATION_HEADER = "x-request-id";
export const CORRELATION_ID_LENGTH = 12;
