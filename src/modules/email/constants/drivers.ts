/**
 * Nombre canónico del driver mock. Se autoregistra eagerly desde el
 * barrel `src/modules/email/index.ts` (D-17) para que `getEmailService()`
 * funcione sin wiring en dev.
 *
 * Los consumers que registren drivers reales pueden usar este string
 * para sobreescribirlo en tests, o ignorarlo si su `EMAIL_DRIVER` env
 * apunta a otro nombre (ej. `"resend"`, `"mailgun"`).
 */
export const MOCK_DRIVER = "mock" as const;
