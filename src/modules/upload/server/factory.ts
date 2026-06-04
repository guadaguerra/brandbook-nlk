import { UPLOAD_DRIVER } from "@/constants/environments";
import { Exception } from "@/services/exception";
import { Logger } from "@/services/logger";
import { MOCK_DRIVER } from "../constants/drivers";
import type { UploadService } from "../types/service";

const logger = new Logger("upload/factory");

type UploadDriverFactory = () => UploadService;

const drivers = new Map<string, UploadDriverFactory>();
let cached: UploadService | null = null;

/**
 * Registra un driver de upload por nombre. Idempotente: registrar el mismo
 * nombre dos veces emite `Logger.warn` y sobreescribe (T-V10 auditable).
 *
 * Bustea el cache module-scope: la próxima llamada a `getUploadService()`
 * re-resuelve a través de la factory function (D-19).
 *
 * Pattern de wiring del consumer: registrar desde `instrumentation.ts`.
 */
export function registerUploadDriver(name: string, factory: UploadDriverFactory): void {
	if (drivers.has(name)) {
		logger.warn(`driver "${name}" already registered — overwriting`);
	}
	drivers.set(name, factory);
	cached = null;
}

/**
 * Resuelve el driver activo según `UPLOAD_DRIVER` env. Fallback a
 * `MOCK_DRIVER` (D-20, sin warning).
 *
 * Tira `UPLOAD_DRIVER_NOT_REGISTERED` (500, prefix sensible) cuando el
 * driver configurado no fue registrado — masked al cliente como
 * `INTERNAL_SERVER_ERROR/500` + dispatch a `Exception.onReport` con el
 * code REAL.
 */
export function getUploadService(): UploadService {
	if (cached) return cached;
	const name = UPLOAD_DRIVER ?? MOCK_DRIVER;
	const factory = drivers.get(name);
	if (!factory) {
		throw new Exception("UPLOAD_DRIVER_NOT_REGISTERED", 500, { driver: name });
	}
	cached = factory();
	return cached;
}
