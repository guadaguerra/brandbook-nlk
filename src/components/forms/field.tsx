"use client";
import { cn } from "@/helpers/cn";
import { ControlStore, FormControl, useControlContext } from "@/modules/forms";
import { ZodType } from "zod";
import { useStore } from "zustand";
import { useShallow } from "zustand/shallow";
import { FieldError } from "./field-error";
import { isSchemaRequired, resolveShowError } from "./helper";
import { FieldMode } from "./types";

/**
 * Snapshot estable para el caso sin `name`/`control` resuelto -- mismo patrón que
 * `emptyControlStore` de `FieldError`/`Fieldset` (`EMPTY_CONTROL_STATE` reusado por referencia
 * en cada `getState`/`getInitialState` para no romper `useSyncExternalStore`).
 */
const EMPTY_CONTROL_STATE = { error: null, isTouched: false, isDirty: false } as unknown as FormControl;

const emptyControlStore: ControlStore = {
	getState: () => EMPTY_CONTROL_STATE,
	getInitialState: () => EMPTY_CONTROL_STATE,
	subscribe: () => () => {},
	setState: () => {},
};

export type FieldProps = {
	/**
	 * Nombre del campo cuyo control se resuelve desde el contexto de forms (`useControlContext`,
	 * mismo mecanismo que `Fieldset`/`FieldError`).
	 */
	name?: string;

	/**
	 * Store de control externo. Mismo tipo que `Fieldset.control`/`FieldError.store` -- naming
	 * consistente con el resto del módulo.
	 */
	control?: ControlStore;

	/** Label del control -- se renderiza junto al control dentro del mismo `<label>` (click-to-toggle). */
	label?: React.ReactNode;

	/**
	 * Modo de disparo del error -- mismo union que `Fieldset`/`FieldError`. Default `"on-any"`
	 * (tocado O modificado).
	 */
	mode?: FieldMode;

	/**
	 * Override manual de "requerido" -- gana sobre la derivación automática. Sin este prop,
	 * `required` se deriva de `isSchemaRequired(schema)` SI el consumidor pasa `schema`; sin
	 * `schema` cae a `false`. A diferencia de `Fieldset` (que resolverá el schema desde el control
	 * más adelante), `<Field>` no tiene acceso directo al schema del control salvo que se lo pasen
	 * explícitamente acá (D-24).
	 */
	required?: boolean;

	/** Schema Zod del campo -- opcional, solo alimenta la derivación automática de `required`. */
	schema?: ZodType<unknown>;

	/** El control real (Checkbox/Radio/Switch) que este `<Field>` envuelve. Wireado en el plan 14-21. */
	children: React.ReactNode;

	className?: string;
};

/**
 * Wrapper liviano SIN caja visual (D-16) que unifica label+control+error+required para toggles
 * (Checkbox/Radio/Switch) -- distinto de `Fieldset` (D-16), que es para campos CON caja visual
 * (inputs). El error se renderiza como texto debajo del control (D-23), mismo patrón visual/i18n
 * que `Fieldset`, reemplazando el Tooltip-tras-ícono-Info inaccesible del `Checkbox` actual (se
 * elimina en el plan de wiring 14-21).
 */
export function Field({ name, control, label, mode = "on-any", required, schema, children, className }: FieldProps) {
	const controlContext = useControlContext<ControlStore>(name || "");
	const resolvedControl = control ?? controlContext ?? emptyControlStore;

	// Mismo selector de 3 keys que `Fieldset` -- evita re-render por cualquier otra key de
	// `FormControl` que este componente ignora.
	const state = useStore(
		resolvedControl,
		useShallow((s) => ({ error: s.error, isTouched: s.isTouched, isDirty: s.isDirty })),
	);

	const showError = resolveShowError(mode, state);
	const hasVisibleError = Boolean(state.error) && showError;

	const isRequired = required ?? (schema ? isSchemaRequired(schema) : false);

	// Mismo criterio `${name}-error` que el `resolvedId` interno de `FieldError` -- calculado acá
	// también para que el control hijo (wireado en 14-21) pueda referenciarlo en su propio
	// `aria-describedby` sin depender del cálculo interno de `FieldError`.
	const errorId = name ? `${name}-error` : undefined;

	return (
		<div className={cn("flex flex-col gap-2xs", className)}>
			<label data-has-error={hasVisibleError} className="group inline-flex items-center gap-xs">
				{children}
				{label && (
					<span className="text-label select-none">
						{label}
						{isRequired && <span className="text-danger">*</span>}
					</span>
				)}
			</label>
			{hasVisibleError && <FieldError store={resolvedControl} mode={mode} id={errorId} className="block text-label text-danger" />}
		</div>
	);
}
