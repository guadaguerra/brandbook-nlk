import { mkdir, unlink, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { Logger } from "@/services/logger";
import { generateUploadKey } from "../../helpers/key-generator";
import type { UploadService } from "../../types/service";

const UPLOAD_DIR = ".dev/uploads";
const URL_PREFIX = "/api/dev/uploads";
const logger = new Logger("upload/mock");

/**
 * Mock default del UploadService. Escribe a `.dev/uploads/<key>` y devuelve
 * URLs locales `/api/dev/uploads/<key>` que el route handler dev sirve
 * (src/app/api/dev/uploads/[...key]/route.ts).
 *
 * `delete` es best-effort — silencia ENOENT (semántica rm -f).
 *
 * Filesystem writes fallan en serverless (Vercel/Lambda — read-only FS).
 * El consumer DEBE registrar un driver real desde `instrumentation.ts`
 * antes de deployar (CONTEXT D-46 / RESEARCH Pitfall 3).
 */
export const mockUploadService: UploadService = {
	async put(input) {
		const key = input.key ?? generateUploadKey(input.name);
		const path = join(UPLOAD_DIR, key);
		await mkdir(dirname(path), { recursive: true });
		await writeFile(path, input.file);
		logger.info("upload mock put", { key, size: input.file.byteLength });
		return { url: `${URL_PREFIX}/${key}`, key };
	},
	async getUrl(key) {
		return `${URL_PREFIX}/${key}`;
	},
	async delete(key) {
		try {
			await unlink(join(UPLOAD_DIR, key));
			logger.info("upload mock delete", { key });
		} catch (err) {
			// best-effort: silencia ENOENT (semántica rm -f).
			if (!(err instanceof Error && "code" in err && (err as { code: string }).code === "ENOENT")) throw err;
		}
	},
};
