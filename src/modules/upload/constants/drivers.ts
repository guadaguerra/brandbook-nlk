/**
 * Nombre canónico del driver mock. Se autoregistra eagerly desde el
 * barrel `src/modules/upload/index.ts` (D-17) para que `getUploadService()`
 * funcione sin wiring en dev.
 *
 * Mirror exacto de la convención en `src/modules/email/constants/drivers.ts`.
 */
export const MOCK_DRIVER = "mock" as const;
