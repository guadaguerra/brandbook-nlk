"use client";
import { cn } from "@/helpers/cn";
import { ControlStore, FormControl, useControlContext } from "@/modules/forms";
import React from "react";
import { useStore } from "zustand";
import { FieldError } from "./field-error";
import { resolveColor, resolveShowError } from "./helper";
import { FieldColor, FieldErrorTip, FieldLabelPosition, FieldMode, FieldSize, FieldVariant } from "./types";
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
	 * PASS-THROUGH puro hacia `<FieldError errorTip={errorTip} />` -- `Fieldset` ya no decide
	 * reemplazo vs. default, sólo reenvía la prop. Ver `FieldErrorTip`/`FieldErrorProps.errorTip`
	 * (`./field-error`) para el contrato completo (default traducido / extensión vía función que
	 * recibe el mensaje ya traducido / reemplazo vía nodo literal).
	 */
	errorTip?: FieldErrorTip;

	startContent?: React.ReactNode;

	endContent?: React.ReactNode;

	/**
	 * Fuerza el estado "flotante" del label interno (`labelPosition="inside"`) independientemente
	 * de foco o valor. Cubre el caso `startContent` (deliberadamente NO implementado como disparador
	 * automático -- decisión del brief) dejando al consumidor forzarlo a mano cuando lo necesite.
	 * Default `false`.
	 */
	blockedLabel?: boolean;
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
	blockedLabel = false,
	ref,
	children,
	...props
}: FieldsetProps) {
	const controlContext = useControlContext<ControlStore>(name || "");
	const resolvedControl = control ?? controlContext ?? emptyControlStore;
	const state = useStore(resolvedControl);

	// Mismo ladder que el default de `mode` en FieldError (field-error.tsx) -- duplicado deliberado,
	// no extraído a un helper compartido (el módulo no tiene ese precedente hoy, D-06 no lo pide).
	const showError = resolveShowError(mode, state);

	const hasVisibleError = Boolean(state.error) && showError;
	const resolvedColor = resolveColor(color, showError, state);

	// Error XOR info: info sólo se calcula/renderiza cuando NO hay error visible.
	const infoContent = !hasVisibleError && (typeof infoTip === "function" ? infoTip(state) : infoTip);

	// `0` cuenta como "con valor" -- un chequeo `Boolean(state.value)` ingenuo lo trataría como vacío.
	const hasValue = state.value !== null && state.value !== undefined && state.value !== "";
	const isLabelFloating = Boolean(blockedLabel) || hasValue;

	// Mismo default que `defaultVariants.size` de `fieldsetVariants` (variants.ts) -- necesitamos el
	// tamaño resuelto acá para la rama JS (nunca cva compound variant, D-09) del notch de size="sm".
	const resolvedSize: FieldSize = size ?? "md";

	// Label flotante de `labelPosition="inside"`: `group-focus-within:` (foco) y `data-[floating=true]:`
	// (valor u `blockedLabel`) SIEMPRE apuntan al MISMO destino visual -- ver bloque `size === "sm"`
	// más abajo para el tratamiento "notch" (label a caballo del borde superior, size="sm" únicamente).
	const floatingLabelClasses = cn(
		"pointer-events-none absolute left-0 top-1/2 -translate-y-1/2 text-body text-(--ui-bg) transition-[top,font-size,background-color,padding-inline] duration-(--duration-fast) ease-standard",
		resolvedSize === "sm"
			? cn(
					"group-focus-within:top-0 group-focus-within:-translate-y-1/2 group-focus-within:text-label",
					"group-focus-within:bg-(--color-background) group-focus-within:px-2xs",
					"data-[floating=true]:top-0 data-[floating=true]:-translate-y-1/2 data-[floating=true]:text-label",
					"data-[floating=true]:bg-(--color-background) data-[floating=true]:px-2xs",
				)
			: cn(
					"group-focus-within:top-2 group-focus-within:-translate-y-1/2 group-focus-within:text-label",
					"data-[floating=true]:top-2 data-[floating=true]:-translate-y-1/2 data-[floating=true]:text-label",
				),
	);

	return (
		<fieldset ref={ref} name={name} className={cn("flex flex-col gap-2xs border-0 p-0 disabled:pointer-events-none disabled:opacity-60", className)} {...props}>
			{/* <label> nativo: envolver el control (vía `children`, en cualquier profundidad de
			    anidamiento) lo asocia implícitamente sin `htmlFor`/`id` -- clic en cualquier parte del
			    <label> (span visible incluido) enfoca el control. Por eso este <label> se iza para
			    envolver TANTO el span visible (labelPosition="outside") COMO el box entero: el span
			    pasa a ser, en ambas posiciones, la ÚNICA fuente de nombre accesible del control -- ya
			    no hace falta el `<legend>` oculto (visualmente hidden) que existía antes acá como
			    redundancia. Asume que `children` (dentro del box) renderiza exactamente un elemento
			    nativo labelable (así es hoy en los cinco field primitives del módulo; ningún `Fieldset`
			    del repo envuelve más de un control). Si en el futuro `Fieldset` llegara a envolver
			    varios controles (ej. un grupo de checkboxes), la asociación implícita se vuelve
			    ambigua y habría que revisarla. */}
			<label className="flex flex-col gap-2xs">
				{labelPosition === "outside" && label && <span className="px-2xs text-label text-foreground/70">{label}</span>}

				{/* Box: `<fieldset>` interno, no `<div>` -- sin `<legend>` adentro se comporta
				    exactamente como un `<div>` (anidar `<fieldset>` dentro de `<fieldset>` es HTML
				    válido); el notch real de `size="sm"` necesita este `<legend>` nativo. `min-w-0`
				    neutraliza el `min-inline-size: min-content` que los navegadores aplican por default
				    a `<fieldset>` -- el Preflight de Tailwind no lo resetea, y sin esto el box no podría
				    encoger dentro de la columna flex. */}
				<fieldset className={cn(fieldsetVariants({ variant, size }), `color-${resolvedColor}`, "min-w-0")}>
					{labelPosition === "inside" && label && (
						<span data-floating={isLabelFloating || undefined} className={floatingLabelClasses}>
							{label}
						</span>
					)}

					<div className="flex items-center gap-sm">
						{startContent && <span className="shrink-0 text-(--ui-bg)">{startContent}</span>}
						<div className="min-w-0 flex-1">{children}</div>
						{endContent && <span className="shrink-0 text-(--ui-bg)">{endContent}</span>}
					</div>
				</fieldset>
			</label>

			{hasVisibleError ? (
				<FieldError store={resolvedControl} mode={mode} errorTip={errorTip} className="block text-label text-danger" />
			) : (
				infoContent && <p className="text-label text-foreground/60">{infoContent}</p>
			)}
		</fieldset>
	);
}
