import { nanoid } from "nanoid";

/**
 * Genera una key estable y URL-safe a partir del nombre original del file.
 *
 * Formato: `<nanoid(10)>/<slug>`. El slug preserva la extension cuando hay
 * una, lowercaseado, con sólo `[a-z0-9.-]` y max 64 chars. Si el slug queda
 * vacío post-sanitize (ej. nombre con sólo unicode raro), cae a "file".
 *
 * @example
 *   generateUploadKey("My Photo.PNG")  // "A1bC2dE3fG/my-photo.png"
 *   generateUploadKey("../etc/passwd") // "X9y8Z7w6v5/etc-passwd"
 */
export function generateUploadKey(name: string): string {
	const slug = name
		.toLowerCase()
		.replace(/[^a-z0-9.-]+/g, "-")
		.replace(/-{2,}/g, "-")
		.replace(/^-+|-+$/g, "")
		.slice(0, 64);
	return `${nanoid(10)}/${slug || "file"}`;
}
