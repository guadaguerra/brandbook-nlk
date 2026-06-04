/**
 * Input para UploadService.put (CONTEXT D-11).
 *
 * `file` es Buffer (Node-native): server actions corren Node runtime y los
 * adapters reales (S3 SDK, Vercel Blob, UploadThing) aceptan Buffer
 * directamente. El caller hace `Buffer.from(await formFile.arrayBuffer())`
 * cuando viene de FormData (helper Phase 7/9, no acá).
 *
 * `name` preserva la extension del archivo original — usada para el slug
 * y para que el caller pueda inferir mime al hacer download.
 *
 * `key` es opcional. Si se omite, el adapter mock invoca
 * `generateUploadKey(name)`. Adapters reales (S3 con path-style) pueden
 * ignorarlo y usar su propio scheme.
 */
export type PutInput = {
	file: Buffer;
	mime: string;
	name: string;
	key?: string;
};

/**
 * Interfaz pública del servicio de upload. Tres operaciones:
 *   - `put`: sube un Buffer + metadata, devuelve `{ url, key }`.
 *   - `getUrl`: dado un key, devuelve una URL accesible.
 *   - `delete`: best-effort — NO tira si el key no existe (semántica `rm -f`).
 *
 * Tamaño máximo y mime allowlist NO viven acá — son business policy de
 * cada adapter (S3 lifecycle policy, mock con env, etc.). Los codes
 * `UPLOAD_TOO_LARGE` (413) e `INVALID_MIME_TYPE` (415) están disponibles
 * para que cada adapter los throw cuando aplique.
 */
export interface UploadService {
	put(input: PutInput): Promise<{ url: string; key: string }>;
	getUrl(key: string): Promise<string>;
	delete(key: string): Promise<void>;
}
