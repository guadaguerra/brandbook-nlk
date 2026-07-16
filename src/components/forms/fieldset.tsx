"use client";
import { cn } from "@/helpers/cn";
import { ControlStore, FormControl, useControlContext, ValidatorError } from "@/modules/forms";
import React from "react";
import { useStore } from "zustand";
import { FieldError } from "./field-error";
import { FieldColor, FieldLabelPosition, FieldMode, FieldSize, FieldVariant } from "./types";
import { fieldsetVariants } from "./variants";

/**
 * Snapshot estable para el caso sin `name`/`control` resuelto (mismo patrón que
 * `emptyControlStore` de `FieldError`, `src/modules/forms/components/field-error.tsx`).
 * CRÍTICO: es una constante módulo-level reusada en cada llamada a `getState`/`getInitialState`.
 * `Fieldset` (a diferencia de `FieldError`) se suscribe SIN selector -- si `getState` devolviera
 * un objeto literal nuevo por llamada, `useSyncExternalStore` vería una referencia distinta en
 * cada invocación y entraría en loop de re-render infinito.
 */
const EMPTY_CONTROL_STATE = { error: null, isTouched: false, isDirty: false } as unknown as FormControl;

const emptyControlStore: ControlStore = {
	getState: () => EMPTY_CONTROL_STATE,
	getInitialState: () => EMPTY_CONTROL_STATE,
	subscribe: () => () => {},
	setState: () => {},
};

export type FieldsetProps = React.ComponentProps<"fieldset"> & {
	/**
	 * Nombre del campo cuyo control se resuelve desde el contexto de forms (`useControlContext`,
	 * mismo mecanismo que `FieldError`/`Input`). Se reenvía también al atributo HTML nativo `name`
	 * del `<fieldset>` (dual-purpose, igual que `Input` hace con su propio `name`).
	 */
	name?: string;

	/**
	 * Store de control externo. Mismo tipo que el `store?: ControlStore` de `FieldError` --
	 * naming inconsistente preexistente en el módulo, no resuelto acá (fuera de alcance). `Fieldset`
	 * usa `control` (nombre de `Input`) porque normalmente se compone junto a un field primitive
	 * pasándole el MISMO store bajo el MISMO nombre de prop.
	 */
	control?: ControlStore;

	variant?: FieldVariant;

	size?: FieldSize;

	/** Solo brand + neutral -- ver `FieldColor`. El color de feedback (`danger`) se deriva del control. */
	color?: FieldColor;

	labelPosition?: FieldLabelPosition;

	label?: React.ReactNode;

	/**
	 * Modo de disparo del error -- mismo union que `FieldErrorProps["mode"]` (`@/modules/forms`).
	 * Gatea el color `danger` del box, el `<FieldError>` interno por defecto, Y `errorTip` (la
	 * extensión manual respeta el mismo gate, nunca se dispara fuera de él). Default `"on-any"`
	 * (tocado O modificado) -- mismo default que `FieldError`.
	 */
	mode?: FieldMode;

	/**
	 * Recibe el `FormControl` resuelto (via `name`/`control`) cuando se usa la forma función --
	 * reactivo por construcción, ya que `Fieldset` se suscribe al control con `useStore`. Sin
	 * binding resuelto, recibe el snapshot vacío `EMPTY_CONTROL_STATE`. Se renderiza AFUERA del
	 * box, en el mismo slot que el error, y sólo cuando NO hay error visible (mutuamente
	 * excluyente con el error -- ver `mode`).
	 */
	infoTip?: React.ReactNode | ((control: FormControl) => React.ReactNode);

	/**
	 * Extensión/override MANUAL del error: si se provee (string/node o función), reemplaza el
	 * `<FieldError>` que `Fieldset` renderiza por defecto para el control vinculado (que ya trae
	 * su propia traducción i18n -- sin `errorTip`, el error NUNCA se muestra como clave cruda).
	 * Comparte el mismo gate que el color `danger` (`mode` + error presente) -- la forma función
	 * sólo se invoca cuando ese gate está activo, por eso el parámetro es `NonNullable`.
	 */
	errorTip?: React.ReactNode | ((error: NonNullable<ValidatorError>) => React.ReactNode);

	startContent?: React.ReactNode;

	endContent?: React.ReactNode;
};

export function Fieldset({
	className,
	name,
	control,
	variant,
	size,
	color = "neutral",
	labelPosition = "outside",
	label,
	mode = "on-any",
	infoTip,
	errorTip,
	startContent,
	endContent,
	ref,
	children,
	...props
}: FieldsetProps) {
	const controlContext = useControlContext<ControlStore>(name || "");
	const resolvedControl = control ?? controlContext ?? emptyControlStore;
	const state = useStore(resolvedControl);

	// Mismo ladder que el default de `mode` en FieldError (field-error.tsx) -- duplicado deliberado,
	// no extraído a un helper compartido (el módulo no tiene ese precedente hoy, D-06 no lo pide).
	let modeAllows: boolean;
	if (mode === "never") modeAllows = false;
	else if (mode === "always") modeAllows = true;
	else if (mode === "on-dirty") modeAllows = state.isDirty;
	else if (mode === "on-touched") modeAllows = state.isTouched;
	else modeAllows = state.isDirty || state.isTouched; // "on-any"

	const hasVisibleError = Boolean(state.error) && modeAllows;
	const resolvedColor: FieldColor | "danger" = hasVisibleError ? "danger" : color;

	// Error XOR info: info sólo se calcula/renderiza cuando NO hay error visible.
	const infoContent = !hasVisibleError && (typeof infoTip === "function" ? infoTip(state) : infoTip);

	// errorTip es una extensión/override manual (ver FieldsetProps) -- si el consumidor lo provee,
	// gana sobre el <FieldError> por defecto. Comparte el gate `hasVisibleError` (mode incluido): la
	// forma función sólo se invoca cuando hay error visible, nunca ve `null`.
	const errorOverrideContent = hasVisibleError && (typeof errorTip === "function" ? (state.error ? errorTip(state.error) : null) : errorTip);

	return (
		<fieldset ref={ref} name={name} className={cn("flex flex-col gap-2xs border-0 p-0 disabled:pointer-events-none disabled:opacity-60", className)} {...props}>
			{/* Nombre accesible real del grupo — única fuente para AT. <legend> solo puede ser hijo
			    directo de <fieldset>, y "inside" pide el label DENTRO del box con su propio border/bg,
			    así que el label VISIBLE se duplica más abajo (afuera o adentro del box), marcado aria-hidden. */}
			{label && <legend className="sr-only">{label}</legend>}

			{labelPosition === "outside" && label && (
				<span aria-hidden className="px-2xs text-label text-foreground/70">
					{label}
				</span>
			)}

			<div className={cn(fieldsetVariants({ variant, size }), `color-${resolvedColor}`)}>
				{labelPosition === "inside" && label && (
					<span aria-hidden className="block text-label text-(--ui-bg)">
						{label}
					</span>
				)}

				<div className="flex items-center gap-sm">
					{startContent && <span className="shrink-0 text-(--ui-bg)">{startContent}</span>}
					<div className="min-w-0 flex-1">{children}</div>
					{endContent && <span className="shrink-0 text-(--ui-bg)">{endContent}</span>}
				</div>
			</div>

			{hasVisibleError ? (
				errorTip !== undefined ? (
					errorOverrideContent && (
						<p role="alert" className="text-label text-danger">
							{errorOverrideContent}
						</p>
					)
				) : (
					<FieldError store={resolvedControl} mode={mode} className="block text-label text-danger" />
				)
			) : (
				infoContent && <p className="text-label text-foreground/60">{infoContent}</p>
			)}
		</fieldset>
	);
}
