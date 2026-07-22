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

	// Phase 1 (AUTH) — jose signing/verification requires SESSION_SECRET; no safe default.
	// Mirrors DB_URI_REQUIRED's fail-loud-at-point-of-use pattern (connect.ts).
	SESSION_SECRET_REQUIRED = "SESSION_SECRET_REQUIRED",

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

	// Phase 5 (D-30) — adapter + observability codes.
	EMAIL_SEND_FAILED = "EMAIL_SEND_FAILED",
	EMAIL_DRIVER_NOT_REGISTERED = "EMAIL_DRIVER_NOT_REGISTERED",
	UPLOAD_FAILED = "UPLOAD_FAILED",
	UPLOAD_DRIVER_NOT_REGISTERED = "UPLOAD_DRIVER_NOT_REGISTERED",
	UPLOAD_TOO_LARGE = "UPLOAD_TOO_LARGE",
	INVALID_MIME_TYPE = "INVALID_MIME_TYPE",
}

export type ExceptionPrimitive = {
	code: ExceptionCode | keyof typeof ExceptionCode;
	status: number;
	details?: Record<string, unknown>;
};

/** Contexto entregado a los handlers de onReport por cada excepción capturada en safe(). */
export interface ExceptionReportContext {
	correlationId?: string;
	source: "safe-catch"; // v1 only safe(); v2 may add "manual-throw" (CONTEXT D-27)
	capturedAt: Date;
}

export type ExceptionReportHandler = (
	exception: ExceptionPrimitive,
	context: ExceptionReportContext,
) => void | Promise<void>;

/**
 * Type guard que valida que `code` es un valor propio de `ExceptionCode` (no una
 * propiedad heredada de `Object.prototype` como `toString`/`hasOwnProperty`).
 * Usar `Object.values(...).includes(...)` evita walk del prototype chain que
 * sí ocurre con `ExceptionCode[code]`.
 */
const isKnownExceptionCode = (code: unknown): code is ExceptionCode =>
	typeof code === "string" && (Object.values(ExceptionCode) as string[]).includes(code);

export class Exception extends Error {
	public details?: Record<string, unknown>;

	private static reportHandlers: ExceptionReportHandler[] = [];

	// Phase 5 — el correlation-id se lee vía este reader inyectado, NO importando
	// `correlation` directamente: `Exception` vive en el grafo del cliente (el store
	// zustand de session importa la clase), y `correlation.ts` depende de
	// `node:async_hooks` (server-only). El módulo server-only `correlation.ts` se
	// auto-registra acá vía `setCorrelationReader`; en el cliente el reader queda en
	// su default no-op y `node:async_hooks` nunca entra al bundle.
	private static correlationReader: () => string | undefined = () => undefined;

	static setCorrelationReader(reader: () => string | undefined): void {
		Exception.correlationReader = reader;
	}

	static onReport(handler: ExceptionReportHandler): () => void {
		Exception.reportHandlers.push(handler);
		return () => {
			Exception.reportHandlers = Exception.reportHandlers.filter((h) => h !== handler);
		};
	}

	static dispatchReport(exception: ExceptionPrimitive, context: ExceptionReportContext): void {
		for (const handler of Exception.reportHandlers) {
			try {
				const result = handler(exception, context);
				if (result instanceof Promise) {
					result.catch((err) => console.warn("[Exception.onReport handler rejected]", err));
				}
			} catch (err) {
				console.warn("[Exception.onReport handler threw]", err);
			}
		}
	}

	constructor(
		public code: ExceptionCode | keyof typeof ExceptionCode = "INTERNAL_SERVER_ERROR",
		public status: number = 500,
		details?: Record<string, unknown>,
	) {
		super(code);
		this.name = code;

		// Phase 5 (D-36) — auto-inject correlation-id cuando un scope ALS está activo.
		// Round-trip safety (RESEARCH Wave-0 C): si el payload entrante YA trae un
		// correlationId (caso típico: Exception.from(primitive) reconstruyendo desde
		// un envelope que ya cruzó la red), preservamos el existente — el id del
		// request original gana sobre el id del request actual del client.
		const inboundId = typeof details?.correlationId === "string" ? details.correlationId : undefined;
		const activeId = Exception.correlationReader();
		const finalId = inboundId ?? activeId;
		this.details = finalId !== undefined
			? { ...details, correlationId: finalId }
			: details;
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
