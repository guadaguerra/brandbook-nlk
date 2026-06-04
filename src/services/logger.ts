type LoggerOptions = {
	supportColors?: boolean;
};

type LogLevel = "log" | "info" | "warn" | "error";

export interface LogEntry {
	level: LogLevel;
	tag: string;
	timestamp: Date;
	messages: unknown[];
	correlationId?: string;
}

export type LogHandler = (entry: LogEntry) => void | Promise<void>;

export class Logger {
	private static handlers: LogHandler[] = [];

	// Phase 5 — correlation-id vía reader inyectado en vez de importar `correlation`
	// directamente: `Logger` puede terminar en el grafo del cliente y `correlation.ts`
	// depende de `node:async_hooks` (server-only). `correlation.ts` se auto-registra
	// vía `setCorrelationReader`; en cliente el reader queda no-op.
	private static correlationReader: () => string | undefined = () => undefined;

	static setCorrelationReader(reader: () => string | undefined): void {
		Logger.correlationReader = reader;
	}

	static onLog(handler: LogHandler): () => void {
		Logger.handlers.push(handler);
		return () => {
			Logger.handlers = Logger.handlers.filter((h) => h !== handler);
		};
	}

	private supportColors: boolean;

	constructor(
		private service: string,
		options: LoggerOptions = {},
	) {
		this.supportColors = options.supportColors ?? false;
	}

	public blue = (message: string | number) => (this.supportColors ? `\x1b[34m${message}\x1b[0m` : `${message}`);
	public red = (message: string | number) => (this.supportColors ? `\x1b[31m${message}\x1b[0m` : `${message}`);
	public green = (message: string | number) => (this.supportColors ? `\x1b[32m${message}\x1b[0m` : `${message}`);
	public yellow = (message: string | number) => (this.supportColors ? `\x1b[33m${message}\x1b[0m` : `${message}`);
	public cyan = (message: string | number) => (this.supportColors ? `\x1b[36m${message}\x1b[0m` : `${message}`);
	public magenta = (message: string | number) => (this.supportColors ? `\x1b[35m${message}\x1b[0m` : `${message}`);
	public gray = (message: string | number) => (this.supportColors ? `\x1b[90m${message}\x1b[0m` : `${message}`);
	public white = (message: string | number) => (this.supportColors ? `\x1b[37m${message}\x1b[0m` : `${message}`);

	private emit(level: LogLevel, ...messages: unknown[]): void {
		const entry: LogEntry = {
			level,
			tag: this.service,
			timestamp: new Date(),
			messages,
			correlationId: Logger.correlationReader(),
		};

		// 1. Console output first — preserves existing dev UX exactly.
		const date = entry.timestamp.toLocaleString().padEnd(this.supportColors ? 0 : 10);
		const service = (level === "log" ? this.green(`[${this.service}]`) : level === "info" ? this.blue(`[${this.service}]`) : level === "warn" ? this.yellow(`[${this.service}]`) : this.red(`[${this.service}]`)).padEnd(this.supportColors ? 0 : 10);

		if (level === "log") {
			const type = this.green("LOG").padEnd(this.supportColors ? 0 : 13);
			const coloredMessages = messages.map((m) => (typeof m === "string" ? this.green(m) : m));
			console.log(`${type} - ${date} - ${service}`, ...coloredMessages);
		} else if (level === "info") {
			const type = this.blue("INFO").padEnd(this.supportColors ? 0 : 13);
			const coloredMessages = messages.map((m) => (typeof m === "string" ? this.blue(m) : m));
			console.info(`${type} - ${date} - ${service}`, ...coloredMessages);
		} else if (level === "warn") {
			const type = this.yellow("WARN").padEnd(this.supportColors ? 0 : 13);
			const coloredMessages = messages.map((m) => (typeof m === "string" ? this.yellow(m) : m));
			console.warn(`${type} - ${date} - ${service}`, ...coloredMessages);
		} else {
			const type = this.red("ERROR").padEnd(this.supportColors ? 0 : 13);
			const coloredMessages = messages.map((m) => (typeof m === "string" ? this.red(m) : m));
			console.error(`${type} - ${date} - ${service}`, ...coloredMessages);
		}

		// 2. Dispatch handlers after console — fire-and-forget, per-handler isolation.
		for (const handler of Logger.handlers) {
			try {
				const result = handler(entry);
				if (result instanceof Promise) {
					result.catch((err) => console.warn("[logger.onLog handler rejected]", err));
				}
			} catch (err) {
				console.warn("[logger.onLog handler threw]", err);
			}
		}
	}

	public log(...messages: unknown[]) { this.emit("log", ...messages); }
	public info(...messages: unknown[]) { this.emit("info", ...messages); }
	public warn(...messages: unknown[]) { this.emit("warn", ...messages); }
	public error(...messages: unknown[]) { this.emit("error", ...messages); }

	public timer(label: string) {
		const type = this.cyan("TIME").padEnd(this.supportColors ? 0 : 13);
		const service = this.cyan(`[${this.service}]`).padEnd(this.supportColors ? 0 : 10);

		const start = Date.now();
		return () => {
			const end = Date.now();
			const date = this.diffTimeSmart(start, end);

			console.log(`${type} ${service} ${this.magenta(label)} ${this.blue(date)}`);
		};
	}

	private diffTimeSmart(t1: number | Date | string, t2: number | Date | string) {
		const toMs = (t: number | Date | string) => {
			if (t instanceof Date) return t.getTime();
			if (typeof t === "string") return new Date(t).getTime();
			if (typeof t === "number") return t;
			throw new Error("Formato de fecha inválido");
		};

		const diffMs = Math.abs(toMs(t2) - toMs(t1));

		if (diffMs < 1000) {
			return `${diffMs}ms`;
		}

		if (diffMs < 60000) {
			return `${diffMs / 1000}s`;
		}

		return `${diffMs / 60000}m`;
	}
}
