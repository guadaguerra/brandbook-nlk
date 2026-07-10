import { z } from "zod"

/**
 * Opciones de validacion para `fileSchema` (D-11).
 */
export type FileSchemaOptions = {
	/** Tamaño maximo del archivo en bytes */
	maxSize?: number
	/** Tipos MIME permitidos (validados via z.file().mime() -- reportados por el browser, no confiables per se) */
	types?: string[]
	/** Extensiones permitidas (validadas via refine sobre el nombre del archivo -- chequeo adicional, no reemplazo de mime) */
	extensions?: string[]
}

/**
 * Schema de archivo sobre `z.file()` nativo de Zod 4 (D-11). Valida tamaño, tipo MIME y extension.
 * `z.file().mime()` valida el MIME reportado por el browser -- no el contenido real; un `.pdf.exe`
 * con MIME spoofeado solo pasaria `.mime()`, por eso el refine de extension es un chequeo adicional
 * (no un reemplazo). La validacion de contenido real (magic bytes) es responsabilidad del adapter
 * UploadService server-side (T-07-08, fuera de scope de Phase 7).
 *
 * @example
 * ```typescript
 * fileSchema({ maxSize: 5 * 1024 * 1024, types: ["image/png"], extensions: ["png"] })
 * fileSchema() // sin opciones, cualquier File pasa
 * ```
 */
export function fileSchema({ maxSize, types, extensions }: FileSchemaOptions = {}) {
	let schema = z.file()

	if (maxSize) schema = schema.max(maxSize, "forms.file.max_size")
	if (types && types.length > 0) schema = schema.mime(types as [string, ...string[]], "forms.file.type")
	if (extensions && extensions.length > 0) {
		return schema.refine((file) => extensions.includes(file.name.split(".").pop() ?? ""), "forms.file.extension")
	}

	return schema
}
