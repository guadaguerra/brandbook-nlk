import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { nanoid } from "nanoid";
import { Logger } from "@/services/logger";
import type { EmailService } from "../../types/service";

const OUTBOX_DIR = ".dev/email-outbox";
const logger = new Logger("email/mock");

/**
 * Mock default del EmailService. Loguea via Logger + escribe el payload
 * completo a `.dev/email-outbox/<ISO>-<safeTo>-<id>.json` para
 * inspección manual durante desarrollo.
 *
 * El `id` retornado es `"mock-" + nanoid(8)` — emula el ack-id de Resend
 * para que el caller pueda persistirlo en DB sin adaptar shape entre
 * mock y real.
 *
 * Filesystem writes fallan en serverless (Vercel/Lambda — read-only FS).
 * El consumer DEBE registrar un driver real desde `instrumentation.ts`
 * antes de deployar (CONTEXT D-46 / RESEARCH Pitfall 3).
 */
export const mockEmailService: EmailService = {
	async send(input) {
		const id = "mock-" + nanoid(8);
		const timestamp = new Date().toISOString();
		const to = Array.isArray(input.to) ? input.to.join(",") : input.to;

		logger.info("email mock send", { id, to, template: input.template });

		await mkdir(OUTBOX_DIR, { recursive: true });
		const safeTo = to.replace(/[^a-z0-9@.-]/gi, "_");
		const filename = `${timestamp.replace(/[:.]/g, "-")}-${safeTo}-${id}.json`;
		await writeFile(join(OUTBOX_DIR, filename), JSON.stringify({ id, timestamp, ...input }, null, 2));

		return { id };
	},
};
