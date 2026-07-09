export type FormDataOptions = {
	mode?: "json" | "form"
	formData?: FormData
	namespace?: string
	nulleable?: boolean
	includeEmpty?: boolean
}

export function toFormData<T extends Record<string, any> | any[]>(data: T, options: FormDataOptions = {}): FormData {
	const { mode = "form", formData = new FormData(), namespace = "", nulleable = true, includeEmpty = true } = options

	const isPlainObject = (value: unknown): value is Record<string, unknown> => {
		return typeof value === "object" && value !== null && !Array.isArray(value) && !(value instanceof Date) && !(value instanceof File) && !(value instanceof Blob)
	}

	const getNamespace = (key: string | number) => {
		if (mode === "form") {
			if (typeof key === "number") return `${namespace}[${key}]`
			return `${namespace}.${key}`
		}

		return `${key}`
	}

	const append = (key: string | number, value: any) => {
		const namespace = getNamespace(key)

		if (value === undefined) return
		if (value === null) {
			if (nulleable) return formData.append(namespace, "null")
			return
		}

		if (Array.isArray(value) || isPlainObject(value)) {
			if (Array.isArray(value) && value.length === 0 && !includeEmpty) return
			if (isPlainObject(value) && Object.keys(value).length === 0 && !includeEmpty) return

			if (mode === "json") return formData.append(namespace, JSON.stringify(value))
			return toFormData(value, { formData, namespace })
		}

		if (value instanceof File || value instanceof Blob) return formData.append(namespace, value)
		if (value instanceof Date) return formData.append(namespace, value.toISOString())

		return formData.append(namespace, value.toString())
	}

	if (Array.isArray(data)) {
		data.forEach((value, index) => append(index, value))
		return formData
	}

	Object.entries(data).forEach(([key, value]) => append(key, value))
	return formData
}

// --------------------------------------------------
// Opciones de parseo
// --------------------------------------------------
export type ParseFormDataOptions = {
	mode?: "json" | "form" // default: "form"
	parseNull?: boolean // convierte el string "null" a null
	parseNumbers?: boolean // ints / floats -> number
	parseBooleans?: boolean // "true"/"false" -> boolean
	parseDates?: boolean // ISO → Date
	parseJSON?: boolean // JSON.parse cuando aplique (auto‑true en mode:"json")
}

// --------------------------------------------------
// Función principal
// --------------------------------------------------
export function parseFormData(
	formData: FormData,
	{ mode = "form", parseNull = true, parseNumbers = true, parseBooleans = true, parseDates = true, parseJSON = mode === "json" }: ParseFormDataOptions = {}
): Record<string, any> | any[] {
	const result: Record<string, any> = {}

	/** 1) Normaliza la clave "phones[0].number" -> ["phones", "0", "number"] */
	const splitKey = (key: string): string[] =>
		key
			.replace(/\[(\d+)\]/g, ".$1") // [0] -> .0
			.split(".")
			.filter(Boolean)

	/** 2) Interpreta el contenido del FormDataEntryValue */
	const coerce = (val: FormDataEntryValue): any => {
		if (val instanceof Blob) return val // incluye File
		const str = val.toString()

		if (parseNull && str === "null") return null
		if (parseBooleans && (str === "true" || str === "false")) return str === "true"
		if (parseNumbers && str.trim() !== "" && !isNaN(Number(str))) return Number(str)
		if (parseDates && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}/.test(str)) return new Date(str)
		if (parseJSON) {
			try {
				return JSON.parse(str)
			} catch {
				/* no-op */
			}
		}
		return str
	}

	/** 3) Inserta recursivamente el valor en `result` */
	const addPath = (obj: Record<string, any>, path: string[], value: any) => {
		const token = path[0]
		const isLast = path.length === 1
		const key: string | number = /^\d+$/.test(token) ? +token : token

		if (isLast) {
			if (Array.isArray(obj)) obj[key as number] = value
			else obj[key as string] = value
			return
		}

		// decide si el siguiente nodo debe ser array u objeto
		const nextIsIndex = /^\d+$/.test(path[1])
		const container = nextIsIndex ? [] : {}

		if (Array.isArray(obj)) {
			if (obj[key as number] == null) obj[key as number] = container
			addPath(obj[key as number], path.slice(1), value)
		} else {
			if (obj[key as string] == null) obj[key as string] = container
			addPath(obj[key as string], path.slice(1), value)
		}
	}

	// --------------------------------------------------
	// Recorrer pares clave‑valor del FormData
	// --------------------------------------------------

	const entries = Object.fromEntries(formData.entries())
	for (const [rawKey, rawVal] of Object.entries(entries)) {
		const key = rawKey as string
		const value = coerce(rawVal)
		if (mode === "json") {
			// En modo JSON no hay claves anidadas: 1‑a‑1
			result[key] = value
		} else {
			addPath(result, splitKey(key), value)
		}
	}

	// Si todas las claves raíz son índices numéricos contiguos, devuelvo array
	if (!mode || (mode === "form" && Object.keys(result).every((k) => /^\d+$/.test(k)))) {
		const arr: any[] = []
		Object.entries(result).forEach(([k, v]) => (arr[+k] = v))
		return arr
	}

	return result
}
