"use client";
import { cn } from "@/helpers/cn";
import { ControlStore, FormControl, useControlContext, ValidatorError } from "@/modules/forms";
import React from "react";
import { useStore } from "zustand";
import { FieldColor, FieldLabelPosition, FieldSize, FieldVariant } from "./types";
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
	 * Recibe el `FormControl` resuelto (via `name`/`control`) cuando se usa la forma función --
	 * reactivo por construcción, ya que `Fieldset` se suscribe al control con `useStore`. Sin
	 * binding resuelto, recibe el snapshot vacío `EMPTY_CONTROL_STATE`.
	 */
	infoTip?: React.ReactNode | ((control: FormControl) => React.ReactNode);

	/**
	 * Recibe el `ValidatorError` resuelto del control vinculado (`control.error`), reactivo igual que
	 * `infoTip`. El parámetro es `NonNullable` porque la forma función solo se invoca cuando hay un
	 * error VISIBLE (mismo gate que el color `danger`) -- el callback nunca ve `null`.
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

	// Mismo gate que el default de FieldError (mode="on-any"): un campo pristine no debe mostrar
	// error apenas monta. Solo `danger` tiene derivación -- success/warning/info no tienen señal
	// de control equivalente hoy y agregarlos sería sobre-construir sin pedido (ver Objetivo).
	const hasVisibleError = Boolean(state.error) && (state.isTouched || state.isDirty);
	const resolvedColor: FieldColor | "danger" = hasVisibleError ? "danger" : color;

	const infoContent = typeof infoTip === "function" ? infoTip(state) : infoTip;

	// El errorTip comparte el gate de `hasVisibleError` con el color: sin error visible no se invoca
	// la forma función. El check de `state.error` estrecha `ValidatorError` (que incluye `null` en su
	// propia definición) a la forma no-nullable que declara el callback.
	const errorContent = typeof errorTip === "function" ? (hasVisibleError && state.error ? errorTip(state.error) : null) : errorTip;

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

				{infoContent && <p className="text-label text-foreground/60">{infoContent}</p>}
			</div>

			{errorContent && (
				<p role="alert" className="text-label text-danger">
					{errorContent}
				</p>
			)}
		</fieldset>
	);
}
