"use client";
import { useTranslations } from "next-intl";
import { useStore } from "zustand";
import { ControlStore, FormControl, useControlContext } from "@/modules/forms";

/**
 * Store fallback null-safe para cuando el control aun no existe en el contexto
 * (mismo patron que el fallback interno de useControlContext).
 */
const emptyControlStore: ControlStore = {
	getState: () => ({ error: null, isTouched: false }) as unknown as FormControl,
	getInitialState: () => ({ error: null, isTouched: false }) as unknown as FormControl,
	subscribe: () => () => {},
	setState: () => {},
};

export type FieldErrorProps = React.ComponentProps<"span"> & {
	/** Nombre del campo cuyo error se resuelve desde el contexto del formulario */
	name?: string;
	/** Store del formulario (opcional) */
	store?: ControlStore;
	/** Modo de renderizado */
	mode?: "on-touched" | "on-dirty" | "on-any" | "always" | "never";
	/**
	 * Contrato único que cubre extensión Y reemplazo del contenido del error.
	 * - `undefined` (default): se renderiza el mensaje traducido por defecto.
	 * - función: se invoca con ESE MISMO mensaje ya traducido como argumento; su resultado
	 *   reemplaza el render -- permite envolver/extender el mensaje real (ej. anteponer un
	 *   ícono, o concatenar texto adicional), sin perder el default traducido.
	 * - nodo/string literal (no función): reemplaza el mensaje entero por completo, sin ver
	 *   el default -- override puro.
	 */
	errorTip?: React.ReactNode | ((message: string) => React.ReactNode);
};

/**
 * Renderiza el error i18n distilado de un campo, separado del rendering del input (input-only, D-15).
 * No renderiza nada si el control no tiene error o si aun no fue tocado.
 */
export function FieldError({ name, store, mode = "on-any", errorTip, id, ...props }: FieldErrorProps) {
	const controlContext = useControlContext<ControlStore>(name || "");
	const control = store ?? controlContext ?? emptyControlStore;
	const t = useTranslations();

	// D-23: id determinístico (`props.id` explícito o derivado de `name`) consumible por
	// `aria-describedby` desde el control que este error describe. `id` se destructura afuera de
	// `...props` para no pasarlo dos veces al `<span>`.
	const resolvedId = id ?? (name ? `${name}-error` : undefined);

	const error = useStore(control, (state) => state.error);
	const isTouched = useStore(control, (state) => state.isTouched);
	const isDirty = useStore(control, (state) => state.isDirty);

	let shouldRender;
	if (mode === "never") shouldRender = false;
	if (mode === "always") shouldRender = true;
	if (mode === "on-dirty") shouldRender = isDirty;
	if (mode === "on-touched") shouldRender = isTouched;
	if (mode === "on-any") shouldRender = isDirty || isTouched;

	if (!error || !shouldRender) return null;

	// `ValidatorError.params` es `Record<string, unknown>` (D-14, acepta cualquier param de validator),
	// pero `next-intl`'s `t(key, values)` solo acepta primitivos interpolables (string | number | Date).
	// Los validators del template solo inyectan primitivos (ej: `{ min: 5 }`), así que el narrow acá
	// es seguro -- ver AGENTS.md § i18n. Cero cambio de runtime, solo satisface el tipo de next-intl.
	const params = error.params as Record<string, string | number | Date> | undefined;

	const message = t.has(error.key) ? t(error.key, params) : error.key;
	const content = errorTip === undefined ? message : typeof errorTip === "function" ? errorTip(message) : errorTip;

	return (
		<span id={resolvedId} role="alert" {...props}>
			{content}
		</span>
	);
}
