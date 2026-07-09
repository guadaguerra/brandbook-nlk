import { ValidatorError, ValidatorFn } from "../interfaces/common"

/**
 * Opciones de configuración para validadores de archivos.
 */
interface FileValidator {
	/** Tamaño máximo del archivo en bytes */
	maxSize?: number
	/** Tipos MIME permitidos (ej: ['image/jpeg', 'image/png']) */
	types?: string[]
	/** Extensiones de archivo permitidas (ej: ['jpg', 'png', 'pdf']) */
	extensions?: string[]
}

function isEmpty(value: any): boolean {
	if (value == null || value === undefined) return true
	if (Array.isArray(value) || typeof value === "string") return value.length === 0
	if (value instanceof Set || value instanceof Map) return value.size === 0
	return false
}

function getSize(value: any): number {
	if (Array.isArray(value) || typeof value === "string") return value.length
	if (value instanceof Set || value instanceof Map) return value.size
	return 0
}

/**
 * Clase que contiene todos los validadores predefinidos para formularios.
 * Proporciona validadores comunes para tipos de datos y casos de uso específicos.
 *
 * @example
 * ```typescript
 * const nameControl = useFormControl({
 *   value: '',
 *   validators: [Validators.required, Validators.minLength(2)]
 * })
 *
 * const emailControl = useFormControl({
 *   value: '',
 *   validators: [Validators.required, Validators.email]
 * })
 * ```
 */
export class Validators {
	/**
	 * Valida que el valor no esté vacío.
	 * Acepta strings, arrays, Sets, Maps y otros valores verificando si están vacíos.
	 *
	 * @param value - Valor a validar
	 * @returns Error si está vacío, null si es válido
	 *
	 * @example
	 * ```typescript
	 * Validators.required('') // { required: true }
	 * Validators.required('texto') // null
	 * ```
	 */
	static required(value: any): ValidatorError | null {
		if (isEmpty(value)) return { required: true }
		return null
	}

	/**
	 * Valida que el valor sea exactamente `true`.
	 * Útil para checkboxes de términos y condiciones.
	 *
	 * @param value - Valor booleano a validar
	 * @returns Error si no es true, null si es válido
	 *
	 * @example
	 * ```typescript
	 * Validators.requiredTrue(true) // null
	 * Validators.requiredTrue(false) // { required: true }
	 * ```
	 */
	static requiredTrue(value: boolean): ValidatorError | null {
		if (value !== true) return { required: true }
		return null
	}

	/**
	 * Crea un validador que verifica si el valor coincide con un patrón regex.
	 *
	 * @param pattern - Patrón regex como string o RegExp
	 * @returns Función validadora
	 *
	 * @example
	 * ```typescript
	 * const phoneValidator = Validators.pattern(/^\d{3}-\d{3}-\d{4}$/)
	 * const codeValidator = Validators.pattern('^[A-Z]{3}\\d{3}$')
	 * ```
	 */
	static pattern(pattern: string | RegExp): ValidatorFn {
		return function patternFn(value: string): ValidatorError | null {
			if (isEmpty(value)) return null
			let regex = pattern instanceof RegExp ? pattern : new RegExp(pattern)
			if (typeof pattern === "string") {
				let regExpStr = ""
				if (pattern.charAt(0) !== "^") regExpStr += "^"
				regExpStr += pattern
				if (pattern.charAt(pattern.length - 1) !== "$") regExpStr += "$"

				regex = new RegExp(regExpStr)
			}
			if (!regex.test(value)) return { pattern: { requiredPattern: regex.source, actualValue: value } }
			return null
		}
	}

	/**
	 * Crea un validador que verifica si el valor está en una lista de valores permitidos.
	 *
	 * @param values - Array de valores permitidos
	 * @returns Función validadora
	 *
	 * @example
	 * ```typescript
	 * const statusValidator = Validators.enum(['active', 'inactive', 'pending'])
	 * const colorsValidator = Validators.enum(['red', 'green', 'blue'])
	 * ```
	 */
	static enum(values: any[]): ValidatorFn {
		return function enumFn(value: any): ValidatorError | null {
			if (isEmpty(value)) return null
			if (Array.isArray(value)) {
				for (const item of value) {
					if (!values.includes(item)) return { enum: true }
				}
				return null
			}
			if (!values.includes(value)) return { enum: true }
			return null
		}
	}

	/**
	 * Valida que el valor sea un email válido.
	 * Utiliza una expresión regular básica para verificar el formato.
	 *
	 * @param value - String a validar como email
	 * @returns Error si no es email válido, null si es válido
	 *
	 * @example
	 * ```typescript
	 * Validators.email('test@example.com') // null
	 * Validators.email('invalid-email') // { email: true }
	 * ```
	 */
	static email(value: string): ValidatorError | null {
		if (isEmpty(value)) return null
		if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) return { email: true }
		return null
	}

	/**
	 * Crea un validador de longitud mínima.
	 * Funciona con strings, arrays, Sets y Maps.
	 *
	 * @param min - Longitud mínima requerida
	 * @returns Función validadora
	 *
	 * @example
	 * ```typescript
	 * const nameValidator = Validators.minLength(2)
	 * const passwordValidator = Validators.minLength(8)
	 * ```
	 */
	static minLength(min: number): ValidatorFn {
		return function minLengthFn(value: any): ValidatorError | null {
			if (isEmpty(value)) return null
			const size = getSize(value)
			if (size < min) return { minLength: { requiredLength: min, actualLength: size } }
			return null
		}
	}

	/**
	 * Crea un validador de longitud máxima.
	 * Funciona con strings, arrays, Sets y Maps.
	 *
	 * @param max - Longitud máxima permitida
	 * @returns Función validadora
	 *
	 * @example
	 * ```typescript
	 * const bioValidator = Validators.maxLength(500)
	 * const usernameValidator = Validators.maxLength(20)
	 * ```
	 */
	static maxLength(max: number): ValidatorFn {
		return function maxLengthFn(value: any): ValidatorError | null {
			if (isEmpty(value)) return null
			const size = getSize(value)
			if (size > max) return { maxLength: { requiredLength: max, actualLength: size } }
			return null
		}
	}

	/**
	 * Crea un validador de valor mínimo.
	 * Funciona con números y fechas.
	 *
	 * @param min - Valor mínimo permitido
	 * @returns Función validadora
	 *
	 * @example
	 * ```typescript
	 * const ageValidator = Validators.min(18)
	 * const dateValidator = Validators.min(new Date('2024-01-01'))
	 * ```
	 */
	static min(min: number | Date): ValidatorFn {
		return function minFn(value: number | Date): ValidatorError | null {
			if (isEmpty(value)) return null
			if (typeof value === "number" || value instanceof Date) {
				if (value < min) return { min: { required: min, actual: value } }
			}
			return null
		}
	}

	/**
	 * Crea un validador de valor máximo.
	 * Funciona con números y fechas.
	 *
	 * @param max - Valor máximo permitido
	 * @returns Función validadora
	 *
	 * @example
	 * ```typescript
	 * const scoreValidator = Validators.max(100)
	 * const deadlineValidator = Validators.max(new Date('2024-12-31'))
	 * ```
	 */
	static max(max: number | Date): ValidatorFn {
		return function maxFn(value: number | Date): ValidatorError | null {
			if (isEmpty(value)) return null
			if (typeof value === "number" || value instanceof Date) {
				if (value > max) return { max: { required: max, actual: value } }
			}
			return null
		}
	}

	/**
	 * Crea un validador para archivos individuales.
	 * Verifica tamaño, tipo MIME y extensión del archivo.
	 *
	 * @param options - Opciones de validación de archivo
	 * @returns Función validadora
	 *
	 * @example
	 * ```typescript
	 * const imageValidator = Validators.file({
	 *   maxSize: 5 * 1024 * 1024, // 5MB
	 *   types: ['image/jpeg', 'image/png'],
	 *   extensions: ['jpg', 'png']
	 * })
	 * ```
	 */
	static file({ maxSize, types, extensions }: FileValidator = {}): ValidatorFn {
		return function fileFn(value: File): ValidatorError | null {
			if (isEmpty(value)) return null
			if (types && !types.includes(value.type)) return { fileType: { allowedTypes: types, actualType: value.type } }
			if (extensions && !extensions.includes(value.name.split(".").pop()!)) return { fileExtension: { allowedExtensions: extensions, actualExtension: value.name.split(".").pop()! } }
			if (maxSize && value.size > maxSize) return { fileSize: { maxSize, actualSize: value.size } }
			return null
		}
	}

	/**
	 * Crea un validador para múltiples archivos (FileList).
	 * Verifica cada archivo en la lista según las opciones proporcionadas.
	 *
	 * @param options - Opciones de validación de archivos
	 * @returns Función validadora
	 *
	 * @example
	 * ```typescript
	 * const documentsValidator = Validators.files({
	 *   maxSize: 10 * 1024 * 1024, // 10MB por archivo
	 *   types: ['application/pdf', 'image/jpeg'],
	 *   extensions: ['pdf', 'jpg']
	 * })
	 * ```
	 */
	static files({ maxSize, types, extensions }: FileValidator = {}): ValidatorFn {
		return function filesFn(value: FileList | Array<File>): ValidatorError | null {
			if (isEmpty(value)) return null
			if (!(value instanceof FileList) && !Array.isArray(value)) return { files: true }

			let errors: ValidatorError[] = []
			for (let i = 0; i < value.length; i++) {
				const file = value[i]!
				if (isEmpty(file)) continue

				if (!(file instanceof File)) {
					errors.push({ file: true })
					continue
				}

				if (types && !types.includes(file.type)) {
					errors.push({ fileType: { allowedTypes: types, actualType: file.type } })
					continue
				}

				if (extensions && !extensions.includes(file.name.split(".").pop()!)) {
					errors.push({ fileExtension: { allowedExtensions: extensions, actualExtension: file.name.split(".").pop()! } })
					continue
				}

				if (maxSize && file.size > maxSize) {
					errors.push({ fileSize: { maxSize, actualSize: file.size } })
					continue
				}
			}
			return errors.length > 0 ? { files: errors } : null
		}
	}
}
