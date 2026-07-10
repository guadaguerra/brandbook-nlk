/**
 * Devuelve el separador de miles usado por el locale (ej: "," en en-US, "." en es-ES).
 * Formatea un numero de referencia (11111) y toma la parte "group"; sin parte "group" cae a ",".
 */
function getSeparatorGroup(locale: string): string {
	const parts = new Intl.NumberFormat(locale).formatToParts(11111)
	return parts.find((part) => part.type === "group")?.value ?? ","
}

/**
 * Devuelve el separador decimal usado por el locale (ej: "." en en-US, "," en es-ES).
 * Formatea un numero de referencia (1.1) y toma la parte "decimal"; sin parte "decimal" cae a ".".
 */
function getSeparatorDecimal(locale: string): string {
	const parts = new Intl.NumberFormat(locale).formatToParts(1.1)
	return parts.find((part) => part.type === "decimal")?.value ?? "."
}

/**
 * Clase utilitaria que proporciona funciones de parsing y formateo para diferentes tipos de datos.
 * Incluye parsers para strings, números, booleanos, fechas y funciones especializadas para locales específicos.
 *
 * @example
 * ```typescript
 * // Parser básico para string
 * const stringValue = Parsers.toString(123) // "123"
 *
 * // Parser para números con locale
 * const numberParser = Parsers.parseNumber('es-ES')
 * const parsedNumber = numberParser('1.234,56') // 1234.56
 *
 * // Parser para fechas
 * const dateParser = Parsers.parseDate('es-ES', 'date', 'UTC', 'date')
 * const parsedDate = dateParser('25/12/2023')
 * ```
 */
export class Parsers {
	/**
	 * Convierte cualquier valor a string usando String().
	 *
	 * @param value - El valor a convertir
	 * @returns El valor convertido a string
	 *
	 * @example
	 * ```typescript
	 * Parsers.toString(123) // "123"
	 * Parsers.toString(true) // "true"
	 * Parsers.toString(null) // "null"
	 * ```
	 */
	static toString(value: any): any {
		return String(value)
	}

	/**
	 * Elimina espacios en blanco al inicio y final del string.
	 * Si el valor no es string, lo devuelve sin modificar.
	 *
	 * @param value - El valor a procesar
	 * @returns El string sin espacios o el valor original si no es string
	 *
	 * @example
	 * ```typescript
	 * Parsers.trim("  hola  ") // "hola"
	 * Parsers.trim(123) // 123
	 * ```
	 */
	static trim(value: any): any {
		if (typeof value === "string") return value.trim()
		return value
	}

	/**
	 * Convierte un string a minúsculas.
	 * Si el valor no es string, lo devuelve sin modificar.
	 *
	 * @param value - El valor a procesar
	 * @returns El string en minúsculas o el valor original si no es string
	 *
	 * @example
	 * ```typescript
	 * Parsers.toLowerCase("HOLA") // "hola"
	 * Parsers.toLowerCase(123) // 123
	 * ```
	 */
	static toLowerCase(value: any): any {
		if (typeof value === "string") return value.toLowerCase()
		return value
	}

	/**
	 * Convierte un string a mayúsculas.
	 * Si el valor no es string, lo devuelve sin modificar.
	 *
	 * @param value - El valor a procesar
	 * @returns El string en mayúsculas o el valor original si no es string
	 *
	 * @example
	 * ```typescript
	 * Parsers.toUpperCase("hola") // "HOLA"
	 * Parsers.toUpperCase(123) // 123
	 * ```
	 */
	static toUpperCase(value: any): any {
		if (typeof value === "string") return value.toUpperCase()
		return value
	}

	/**
	 * Convierte valores específicos a booleanos.
	 * Reconoce "true"/"false" como strings y 1/0 como números.
	 *
	 * @param value - El valor a convertir
	 * @returns Boolean si coincide con los patrones, el valor original en caso contrario
	 *
	 * @example
	 * ```typescript
	 * Parsers.toBoolean("true") // true
	 * Parsers.toBoolean("false") // false
	 * Parsers.toBoolean(1) // true
	 * Parsers.toBoolean(0) // false
	 * Parsers.toBoolean("other") // "other"
	 * ```
	 */
	static toBoolean(value: any): any {
		if (value === "true") return true
		if (value === "false") return false
		if (value === 1) return true
		if (value === 0) return false
		return value
	}

	/**
	 * Convierte un valor a número si es posible.
	 * Valida que strings contengan solo dígitos y maneja valores null/vacíos.
	 *
	 * @param value - El valor a convertir
	 * @returns Número si la conversión es válida, el valor original en caso contrario
	 *
	 * @example
	 * ```typescript
	 * Parsers.toNumber("123") // 123
	 * Parsers.toNumber("-456") // -456
	 * Parsers.toNumber("") // ""
	 * Parsers.toNumber(null) // null
	 * Parsers.toNumber("abc") // "abc"
	 * ```
	 */
	static toNumber(value: any): any {
		if (value === null || value === "") return value
		if (typeof value === "number") return value
		if (typeof value === "string") {
			if (value.match(/^-?\d+$/)) return Number(value)
		}
		if (!isNaN(Number(value))) return Number(value)
		return value
	}

	/**
	 * Convierte un valor a entero usando parseInt.
	 * Redondea números decimales y valida strings numéricos.
	 *
	 * @param value - El valor a convertir
	 * @returns Entero si la conversión es válida, el valor original en caso contrario
	 *
	 * @example
	 * ```typescript
	 * Parsers.toInt("123") // 123
	 * Parsers.toInt(123.456) // 123
	 * Parsers.toInt("-789") // -789
	 * Parsers.toInt("abc") // "abc"
	 * ```
	 */
	static toInt(value: any): any {
		if (value === null || value === "") return value
		if (typeof value === "number") return parseInt(value.toFixed(0), 10)
		if (typeof value === "string") {
			if (value.match(/^-?\d+$/)) return parseInt(value, 10)
		}
		if (!isNaN(Number(value))) return parseInt(value, 10)
		return value
	}

	/**
	 * Convierte un valor a número decimal usando parseFloat.
	 * Redondea a 2 decimales y valida strings numéricos.
	 *
	 * @param value - El valor a convertir
	 * @returns Float si la conversión es válida, el valor original en caso contrario
	 *
	 * @example
	 * ```typescript
	 * Parsers.toFloat("123.456") // 123.456
	 * Parsers.toFloat(123.456789) // 123.46
	 * Parsers.toFloat("-78.9") // -78.9
	 * Parsers.toFloat("abc") // "abc"
	 * ```
	 */
	static toFloat(value: any): any {
		if (value === null || value === "") return value
		if (typeof value === "number") return parseFloat(value.toFixed(2))
		if (typeof value === "string") {
			if (value.match(/^-?\d+$/)) return parseFloat(value)
		}
		if (!isNaN(Number(value))) return parseFloat(value)
		return value
	}

	/**
	 * Convierte fechas en formato ISO a timestamp (milisegundos).
	 * Reconoce el formato YYYY-MM-DDTHH:mm:ss y números.
	 *
	 * @param value - El valor a convertir (fecha ISO string o número)
	 * @returns Timestamp en milisegundos si es válido, el valor original en caso contrario
	 *
	 * @example
	 * ```typescript
	 * Parsers.toTimestamp("2023-12-25T10:30:00") // 1703505000000
	 * Parsers.toTimestamp(1703505000000) // 1703505000000
	 * Parsers.toTimestamp("invalid") // "invalid"
	 * ```
	 */
	static toTimestamp(value: any): any {
		if (value === null || value === "") return value
		if (typeof value === "number") return value
		if (typeof value === "string") {
			if (value.match(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}$/)) return new Date(value).getTime()
		}
		if (!isNaN(Number(value))) return Number(value)
		return value
	}

	/**
	 * Crea una función parser para números con formato específico de locale.
	 * Maneja separadores de miles y decimales según la configuración regional.
	 *
	 * @param locale - Código de locale (ej: "es-ES", "en-US")
	 * @returns Función parser que convierte strings formateados a números
	 *
	 * @example
	 * ```typescript
	 * const parseUS = Parsers.parseNumber("en-US")
	 * parseUS("1,234.56") // 1234.56
	 *
	 * const parseES = Parsers.parseNumber("es-ES")
	 * parseES("1.234,56") // 1234.56
	 *
	 * const parseDE = Parsers.parseNumber("de-DE")
	 * parseDE("1 234,56") // 1234.56
	 * ```
	 */
	static parseNumber(locale: string = "en-US") {
		return function toNumberFn(value: any) {
			if (value === null || value === "") return value
			if (typeof value === "number") return value

			const separete = getSeparatorGroup(locale)
			const decimal = getSeparatorDecimal(locale)

			const onlyNumbers = new RegExp(`[^\\d-${separete}${decimal}]`, "g")
			value = value.replaceAll(onlyNumbers, "")

			if (typeof value === "string") {
				value = value.replaceAll(separete, "")
				value = value.replace(decimal, ".")
			}

			if (!isNaN(Number(value))) return Number(value)

			return value
		}
	}

	/**
	 * Crea una función parser para fechas con formato específico de locale.
	 * Permite manejar diferentes tipos de formato (fecha, hora, fecha-hora) y diferentes valores de retorno.
	 *
	 * @param locale - Código de locale para el formato de fecha (ej: "es-ES", "en-US")
	 * @param type - Tipo de formato: "date" (solo fecha), "time" (solo hora), "datetime" (fecha y hora)
	 * @param timeZone - Zona horaria para el formateo (actualmente solo soporta "UTC")
	 * @param returned - Formato de retorno: "date" (objeto Date), "timestamp" (milisegundos), "iso" (string ISO), "string" (string de fecha)
	 * @returns Función parser que convierte strings de fecha formateados a objetos Date o timestamps
	 *
	 * @example
	 * ```typescript
	 * // Parser para fechas en español
	 * const parseDate = Parsers.parseDate("es-ES", "date", "UTC", "date")
	 * parseDate("25/12/2023") // Date object
	 *
	 * // Parser para fecha-hora con timestamp
	 * const parseDateTime = Parsers.parseDate("en-US", "datetime", "UTC", "timestamp")
	 * parseDateTime("12/25/2023 14:30:00") // timestamp number
	 *
	 * // Parser solo para hora
	 * const parseTime = Parsers.parseDate("es-ES", "time", "UTC", "iso")
	 * parseTime("14:30:00") // ISO string
	 * ```
	 */
	static parseDate(locale: string = "en-US", type: "date" | "time" | "datetime" = "date", timeZone: "UTC", returned: "date" | "timestamp" | "iso" | "string" = "date") {
		return function toDateFn(value: any) {
			if (value === null || value === "") return value
			// Obtenemos las opciones de formateo segun el tipo de formato

			let options: Intl.DateTimeFormatOptions
			if (type === "time") {
				options = { hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: false, timeZone }
			} else if (type === "datetime") {
				options = { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: false, timeZone }
			} else {
				options = { day: "2-digit", month: "2-digit", year: "numeric", timeZone }
			}

			// Obtenemos las partes del formato
			const date = new Date()
			date.setHours(0, 0, 0, 0)
			const formater = new Intl.DateTimeFormat(locale, options)
			const patterns = formater.formatToParts(date).filter((p) => p.type !== "literal")

			// Obtenemos los indices de los valores que necesitamos formatear
			let idxDay = patterns.findIndex((part) => part.type === "day") + 1
			let idxMonth = patterns.findIndex((part) => part.type === "month") + 1
			let idxYear = patterns.findIndex((part) => part.type === "year") + 1
			let idxHour = patterns.findIndex((part) => part.type === "hour") + 1
			let idxMinute = patterns.findIndex((part) => part.type === "minute") + 1
			let idxSecond = patterns.findIndex((part) => part.type === "second") + 1

			// Generamos una expresion regular para validar el valor y generamos una lista con todos los literales que hay en el formato
			let regExMatch = patterns.reduce((acc, part, idx) => {
				if (part.type === "day") return `${acc}(\\d{0,2})`
				if (part.type === "month") return `${acc}(\\d{0,2})`
				if (part.type === "year") return `${acc}(\\d{0,4})`
				if (part.type === "hour") return `${acc}(\\d{0,2})`
				if (part.type === "minute") return `${acc}(\\d{0,2})`
				if (part.type === "second") return `${acc}(\\d{0,2})`
				return acc
			}, "")

			// Limpiamos el valor de los caracteres no numericos
			const cleaned = value.replace(/\D/g, "")
			const match = cleaned.match(new RegExp(regExMatch))
			if (!match) return cleaned

			// realizamos el formateo del valor
			for (let i = 0; i < patterns.length; i++) {
				const part = patterns[i]

				if (part.type === "second") {
					let second = match[idxSecond]
					if (!second) date.setSeconds(Number(second))
					continue
				}

				if (part.type === "minute") {
					let minute = match[idxMinute]
					if (!minute) date.setMinutes(Number(minute))
					continue
				}

				if (part.type === "hour") {
					let hour = match[idxHour]
					if (!hour) date.setHours(Number(hour))
					continue
				}

				if (part.type === "day") {
					let day = match[idxDay]
					if (!day) date.setDate(Number(day))
					continue
				}

				if (part.type === "month") {
					let month = match[idxMonth]
					if (!month) date.setMonth(Number(month) - 1)
					continue
				}

				if (part.type === "year") {
					let year = match[idxYear]
					if (!year) date.setFullYear(Number(year))
					continue
				}
			}

			if (returned === "iso") return date.toISOString()
			if (returned === "string") return date.toDateString()
			if (returned === "timestamp") return date.getTime()
			return date
		}
	}
}
