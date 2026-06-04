import { AsyncLocalStorage } from "node:async_hooks";
import { Exception } from "./exception";
import { Logger } from "./logger";

type CorrelationStore = { id: string };

const storage = new AsyncLocalStorage<CorrelationStore>();

/**
 * Primitiva ALS para inyección automática del correlation-id per-request.
 * Wave 2 cablea `correlation.get()` en `Logger.emit()` y en el constructor de `Exception`
 * para que cada log entry y cada `Exception.details` incluyan el id sin que el caller haga nada.
 * Fuera de cualquier scope (scripts, build, RSC estático): `correlation.get()` devuelve
 * `undefined` — comportamiento intencional, sin throw ni warning.
 * Para tareas background opt-in: `correlation.run("bg-" + nanoid(), () => job())`.
 *
 * Este módulo es server-only (`node:async_hooks`). NO lo importes desde código que pueda
 * terminar en el bundle del cliente. `Logger` y `Exception` leen el id vía un reader
 * inyectado (registrado abajo como side-effect) justamente para no arrastrar
 * `node:async_hooks` al grafo del cliente. La registración corre la primera vez que
 * un módulo server-only (p.ej. `safe.ts`) importa `correlation`.
 */
export const correlation = {
	run<T>(id: string, fn: () => T): T {
		return storage.run({ id }, fn);
	},
	get(): string | undefined {
		return storage.getStore()?.id;
	},
};

// Inversión de dependencia: el módulo server-only se registra en los servicios
// transversales en lugar de ser importado por ellos (CONTEXT D-36, integración Wave 2/3).
Logger.setCorrelationReader(correlation.get);
Exception.setCorrelationReader(correlation.get);
