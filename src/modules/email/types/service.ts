import type { EmailTemplate } from "./template";

/**
 * Interfaz pública de envío de email. Tipada por discriminated union sobre
 * el literal `template` (D-06). Cada adapter (mock, Resend, Mailgun, etc.)
 * implementa esta interface; el call site llama
 * `getEmailService().send({ to, template: "verify-email", data: {...} })`
 * y TS valida que `data` matche la shape de ese variant.
 *
 * Devuelve `{ id }` — emula el ack-id de Resend/Mailgun para que el caller
 * pueda persistirlo en DB sin adaptar shape entre mock y real.
 */
export interface EmailService {
	send<T extends EmailTemplate["template"]>(
		input: Extract<EmailTemplate, { template: T }> & { to: string | string[] },
	): Promise<{ id: string }>;
}
