import { EMAIL_DRIVER } from "@/constants/environments";
import { Exception } from "@/services/exception";
import { Logger } from "@/services/logger";
import { MOCK_DRIVER } from "../constants/drivers";
import type { EmailService } from "../types/service";

const logger = new Logger("email/factory");

type EmailDriverFactory = () => EmailService;

const drivers = new Map<string, EmailDriverFactory>();
let cached: EmailService | null = null;

/**
 * Registra un driver de email por nombre. Idempotente: registrar el mismo
 * nombre dos veces emite `Logger.warn` y sobreescribe (T-V10 driver-override
 * auditable; runtime-trusted code only).
 *
 * Bustea el cache module-scope: la próxima llamada a `getEmailService()`
 * re-resuelve a través de la factory function (D-19).
 *
 * Pattern de wiring del consumer: registrar desde `instrumentation.ts`
 * (Next 16 entry point que corre antes de cualquier request).
 */
export function registerEmailDriver(name: string, factory: EmailDriverFactory): void {
	if (drivers.has(name)) {
		logger.warn(`driver "${name}" already registered — overwriting`);
	}
	drivers.set(name, factory);
	cached = null;
}

/**
 * Resuelve el driver activo según `EMAIL_DRIVER` env y devuelve la
 * instancia cacheada en module-scope. Si `EMAIL_DRIVER` es unset → fallback
 * a `MOCK_DRIVER` (D-20, sin warning — comportamiento esperado en dev).
 *
 * Tira `EMAIL_DRIVER_NOT_REGISTERED` (500, prefix sensible) si el driver
 * configurado no fue registrado. El throw es capturado por el `safe()`
 * caller → masked al cliente como `INTERNAL_SERVER_ERROR/500` + dispatch
 * a `Exception.onReport` con el code REAL (D-29 ordering).
 */
export function getEmailService(): EmailService {
	if (cached) return cached;
	const name = EMAIL_DRIVER ?? MOCK_DRIVER;
	const factory = drivers.get(name);
	if (!factory) {
		throw new Exception("EMAIL_DRIVER_NOT_REGISTERED", 500, { driver: name });
	}
	cached = factory();
	return cached;
}
