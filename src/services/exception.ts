export type ExceptionPrimitive = {
	code: ExceptionCode | keyof typeof ExceptionCode;
	status: number;
	details?: Record<string, unknown>;
};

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
			let code = ExceptionCode.INTERNAL_SERVER_ERROR;
			if ("code" in error && ExceptionCode[error.code as keyof typeof ExceptionCode]) {
				code = ExceptionCode[error.code as keyof typeof ExceptionCode];
			}
			const status = "status" in error ? error.status : 500;
			const details = "details" in error ? error.details : undefined;
			return new Exception(code, status as number, details as Record<string, unknown>);
		}

		return new Exception(ExceptionCode.INTERNAL_SERVER_ERROR, 500, { error });
	};

	static isException = (error: unknown): error is Exception => {
		if (error instanceof Exception) return true;
		if (typeof error === "object" && error !== null && "code" in error && ExceptionCode[error.code as keyof typeof ExceptionCode]) return true;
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
