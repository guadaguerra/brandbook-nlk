export enum ExceptionCode {
	INTERNAL_SERVER_ERROR = "INTERNAL_SERVER_ERROR",
	INVALID_REQUEST_BODY = "INVALID_REQUEST_BODY",
	UNAUTHORIZED = "UNAUTHORIZED",
	FORBIDDEN = "FORBIDDEN",
	NOT_FOUND = "NOT_FOUND",
	BAD_REQUEST = "BAD_REQUEST",

	USER_NOT_FOUND = "USER_NOT_FOUND",
	USER_INACTIVE = "USER_INACTIVE",
	USER_EXISTS = "USER_EXISTS",
	WRONG_CREDENTIALS = "WRONG_CREDENTIALS",

	// FOUND-02 (D-04) — códigos requeridos por phases siguientes (auth, rate limiting, email).
	INVALID_CREDENTIALS = "INVALID_CREDENTIALS",
	EMAIL_NOT_VERIFIED = "EMAIL_NOT_VERIFIED",
	USER_ALREADY_EXISTS = "USER_ALREADY_EXISTS",
	INVALID_RESET_TOKEN = "INVALID_RESET_TOKEN",
	EXPIRED_RESET_TOKEN = "EXPIRED_RESET_TOKEN",
	WEAK_PASSWORD = "WEAK_PASSWORD",
	TOKEN_INVALID = "TOKEN_INVALID",
	RATE_LIMITED = "RATE_LIMITED",
	EMAIL_TAKEN = "EMAIL_TAKEN",

	// Phase 2 (D-25) — disparado por connect.ts cuando MONGODB_URI falta.
	// Será enmascarado por safe.ts (prefijo DB_ → SENSITIVE_PREFIXES, plan 02-08).
	DB_URI_REQUIRED = "DB_URI_REQUIRED",
}

export type ExceptionPrimitive = {
	code: ExceptionCode | keyof typeof ExceptionCode;
	status: number;
	details?: Record<string, unknown>;
};

/**
 * Type guard que valida que `code` es un valor propio de `ExceptionCode` (no una
 * propiedad heredada de `Object.prototype` como `toString`/`hasOwnProperty`).
 * Usar `Object.values(...).includes(...)` evita walk del prototype chain que
 * sí ocurre con `ExceptionCode[code]`.
 */
const isKnownExceptionCode = (code: unknown): code is ExceptionCode =>
	typeof code === "string" && (Object.values(ExceptionCode) as string[]).includes(code);

export class Exception extends Error {
	constructor(
		public code: ExceptionCode | keyof typeof ExceptionCode = "INTERNAL_SERVER_ERROR",
		public status: number = 500,
		public details?: Record<string, unknown>,
	) {
		super(code);
		this.name = code;
	}

	static from = (error: unknown) => {
		if (error instanceof Exception) return error;

		if (error instanceof Error) {
			return new Exception("INTERNAL_SERVER_ERROR", 500, { error });
		}

		if (typeof error === "object" && error !== null) {
			const candidate = "code" in error ? (error as { code: unknown }).code : undefined;
			const code: ExceptionCode = isKnownExceptionCode(candidate) ? candidate : ExceptionCode.INTERNAL_SERVER_ERROR;
			const rawStatus = "status" in error ? (error as { status: unknown }).status : 500;
			const status = typeof rawStatus === "number" && Number.isFinite(rawStatus) ? rawStatus : 500;
			const rawDetails = "details" in error ? (error as { details: unknown }).details : undefined;
			const details = typeof rawDetails === "object" && rawDetails !== null ? (rawDetails as Record<string, unknown>) : undefined;
			return new Exception(code, status, details);
		}

		return new Exception(ExceptionCode.INTERNAL_SERVER_ERROR, 500, { error });
	};

	static isException = (error: unknown): error is Exception => {
		if (error instanceof Exception) return true;
		if (typeof error === "object" && error !== null && "code" in error) {
			return isKnownExceptionCode((error as { code: unknown }).code);
		}
		return false;
	};

	toJSON(): ExceptionPrimitive {
		return {
			code: this.code,
			status: this.status,
			details: this.details,
		};
	}

	toString(): string {
		return JSON.stringify(this.toJSON());
	}
}
