import { hash, verify, Algorithm } from "@node-rs/argon2";

/**
 * Parámetros OWASP-mínimos para Argon2id (Password Storage Cheat Sheet: m=19456 KiB, t=2, p=1).
 * Los defaults del propio paquete (memoryCost: 4096, timeCost: 3) quedan POR DEBAJO del mínimo
 * de memoria recomendado — siempre se pasan explícitos, nunca se llama hash()/verify() bare.
 */
const ARGON2_OPTIONS = { algorithm: Algorithm.Argon2id, memoryCost: 19_456, timeCost: 2, parallelism: 1 };

export const hashPassword = (plain: string): Promise<string> => hash(plain, ARGON2_OPTIONS);
export const verifyPassword = (hashed: string, plain: string): Promise<boolean> => verify(hashed, plain, ARGON2_OPTIONS);

/**
 * Hash Argon2id real (de un valor descartable), usado como anti-enumeration safety net.
 *
 * `signIn` (Plan 01-02) verifica SIEMPRE contra un hash — incluso cuando el email no existe —
 * para que "email desconocido" y "password incorrecta" tomen el mismo tiempo de respuesta.
 * Debe parsear limpio (`verifyPassword(DUMMY_HASH, x)` resuelve `false`, NUNCA throwea): un
 * literal malformado convertiría logins con email desconocido en 500s y anularía la mitigación
 * silenciosamente. check-foundations.ts (Task 3) lo assertea directamente.
 */
export const DUMMY_HASH = "$argon2id$v=19$m=19456,t=2,p=1$OPmUb8N9sLqYlI+UnY8WSQ$vp8QOkFibIKfc21EYcabSHdEY6bZSQ6/7XhLaMGaV2k";
