"use client";
import { useTranslations } from "next-intl";
import { useStore } from "zustand";
import { useControlContext } from "../hooks/use-control-context";
import { ControlStore, FormControl } from "../types/control";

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
};

/**
 * Renderiza el error i18n distilado de un campo, separado del rendering del input (input-only, D-15).
 * No renderiza nada si el control no tiene error o si aun no fue tocado.
 */
export function FieldError({ name, store, mode = "on-any", ...props }: FieldErrorProps) {
	const controlContext = useControlContext<ControlStore>(name || "");
	const control = store ?? controlContext ?? emptyControlStore;
	const t = useTranslations();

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

	return (
		<span role="alert" {...props}>
			{t(error.key, params)}
		</span>
	);
}
