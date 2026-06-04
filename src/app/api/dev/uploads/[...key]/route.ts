import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { NextResponse } from "next/server";
import { NODE_ENV } from "@/constants/environments";

type Params = { params: Promise<{ key: string[] }> };

/**
 * Dev-only handler que sirve los archivos escritos por el mock upload
 * adapter (`src/modules/upload/server/adapters/mock.ts` — escribe a
 * `.dev/uploads/<key>`).
 *
 * Guardas:
 *   1. `NODE_ENV === "production"` → 404 inmediato. Sin condiciones bajo
 *      las cuales servimos files de filesystem en producción. El consumer
 *      DEBE registrar un driver real (S3, Blob, UploadThing) en
 *      `instrumentation.ts` antes de deployar.
 *   2. Path-traversal sanitization (RESEARCH §Pitfall 6 / T-V12): rechaza
 *      `..` segments y NUL chars con 400. Defense-in-depth aunque el guard
 *      de prod ya bloquea producción.
 *   3. File read error → 404 (file no existe, permissions denied, etc.).
 */
export async function GET(_request: Request, { params }: Params) {
	if (NODE_ENV === "production") {
		return new NextResponse(null, { status: 404 });
	}

	const { key } = await params;

	// Path-traversal sanitization — `..` segments y NUL chars rechazados.
	if (key.some((seg) => seg === ".." || seg.includes("\0"))) {
		return new NextResponse(null, { status: 400 });
	}

	try {
		const file = await readFile(join(".dev/uploads", ...key));
		return new NextResponse(file as unknown as BodyInit, {
			headers: { "Cache-Control": "no-store" },
		});
	} catch {
		return new NextResponse(null, { status: 404 });
	}
}
