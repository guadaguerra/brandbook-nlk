type Message = Message[] | string | number | object | boolean | undefined | null | Error | unknown;

type LoggerOptions = {
	supportColors?: boolean;
};

export class Logger {
	private supportColors: boolean;

	constructor(
		private service: string,
		options: LoggerOptions = {},
	) {
		this.supportColors = options.supportColors ?? false;
	}

	public blue = (message: string | number) => (this.supportColors ? `${message}` : `\x1b[34m${message}\x1b[0m`);
	public red = (message: string | number) => (this.supportColors ? `${message}` : `\x1b[31m${message}\x1b[0m`);
	public green = (message: string | number) => (this.supportColors ? `${message}` : `\x1b[32m${message}\x1b[0m`);
	public yellow = (message: string | number) => (this.supportColors ? `${message}` : `\x1b[33m${message}\x1b[0m`);
	public cyan = (message: string | number) => (this.supportColors ? `${message}` : `\x1b[36m${message}\x1b[0m`);
	public magenta = (message: string | number) => (this.supportColors ? `${message}` : `\x1b[35m${message}\x1b[0m`);
	public gray = (message: string | number) => (this.supportColors ? `${message}` : `\x1b[90m${message}\x1b[0m`);
	public white = (message: string | number) => (this.supportColors ? `${message}` : `\x1b[37m${message}\x1b[0m`);

	public log(...message: Message[]) {
		const type = this.green("LOG").padEnd(this.supportColors ? 0 : 13);
		const date = new Date().toLocaleString().padEnd(this.supportColors ? 0 : 10);
		const service = this.green(`[${this.service}]`).padEnd(this.supportColors ? 0 : 10);

		message = message.map((message) => {
			if (typeof message === "string") return this.green(message);
			return message;
		});

		console.log(`${type} - ${date} - ${service}`, ...message);
	}

	public error(...message: Message[]) {
		const type = this.red("ERROR").padEnd(this.supportColors ? 0 : 13);
		const date = new Date().toLocaleString().padEnd(this.supportColors ? 0 : 10);
		const service = this.red(`[${this.service}]`).padEnd(this.supportColors ? 0 : 10);

		message = message.map((message) => {
			if (typeof message === "string") return this.red(message);
			return message;
		});

		console.error(`${type} - ${date} - ${service}`, ...message);
	}

	public warn(...message: Message[]) {
		const type = this.yellow("WARN").padEnd(this.supportColors ? 0 : 13);
		const date = new Date().toLocaleString().padEnd(this.supportColors ? 0 : 10);
		const service = this.yellow(`[${this.service}]`).padEnd(this.supportColors ? 0 : 10);

		message = message.map((message) => {
			if (typeof message === "string") return this.yellow(message);
			return message;
		});

		console.warn(`${type} - ${date} - ${service}`, ...message);
	}

	public info(...message: Message[]) {
		const type = this.blue("INFO").padEnd(this.supportColors ? 0 : 13);
		const date = new Date().toLocaleString().padEnd(this.supportColors ? 0 : 10);
		const service = this.blue(`[${this.service}]`).padEnd(this.supportColors ? 0 : 10);

		message = message.map((message) => {
			if (typeof message === "string") return this.blue(message);
			return message;
		});

		console.info(`${type} - ${date} - ${service}`, ...message);
	}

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
