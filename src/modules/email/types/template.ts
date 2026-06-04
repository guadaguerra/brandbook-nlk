/**
 * Discriminated union de templates de email.
 *
 * v1 ship solo `_placeholder` para mantener el tipo válido — TS unions
 * necesitan ≥1 variant. Phase 8 (auth) extiende con `verify-email` y
 * `reset-password`. Cada variant fija la shape de `data`, garantizando
 * type-safety end-to-end desde el call site hasta el adapter.
 */
export type EmailTemplate =
	| { template: "_placeholder"; data: Record<string, never> };
// Phase 8 (planned):
//   | { template: "verify-email"; data: { token: string; name: string } }
//   | { template: "reset-password"; data: { token: string; name: string; expiresAt: Date } }
