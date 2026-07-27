"use client";
import { cn } from "@/helpers/cn";
import { ControlStore, FormControl, useControlContext } from "@/modules/forms";
import React from "react";
import { useStore } from "zustand";
import { useShallow } from "zustand/shallow";
import { FieldError } from "./field-error";
import { hasFieldValue, resolveColor, resolveShowError } from "./helper";
import { FieldColor, FieldErrorTip, FieldLabelPosition, FieldMode, FieldSize, FieldVariant } from "./types";
import { fieldContentRevealVariants, fieldFloatingLabelVariants, fieldsetVariants } from "./variants";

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

/**
 * Shape exacto que el selector `useShallow` de `Fieldset` extrae del `FormControl` (D-05) -- NO el
 * `FormControl` completo. `infoTip` (forma función) recibe este subset, no el control entero.
 */
type FieldsetControlState = Pick<FormControl, "error" | "isTouched" | "isDirty" | "value" | "isDisabled">;

export type FieldsetProps = React.ComponentProps<"div"> & {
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

	/** Solo brand + default -- ver `FieldColor`. El color de feedback (`danger`) se deriva del control. */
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
	infoTip?: React.ReactNode | ((control: FieldsetControlState) => React.ReactNode);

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

	/**
	 * D-08: fuerza el ring/borde de foco (`data-active` en el `<fieldset>`) sin que ningún
	 * descendiente tenga foco DOM real -- caso de un popup portaleado abierto (Select/Combobox/
	 * DatePicker de planes posteriores de esta fase, cuyo contenido vive fuera del subárbol del
	 * `<fieldset>` por el portal). `undefined`/`false` no agrega el atributo. Default `undefined`.
	 */
	active?: boolean;

	/**
	 * D-09: id explícito para el `<span>` del label, en vez del `useId()` autogenerado. Un rich
	 * field padre (Select/Combobox/DatePicker/DateRangePicker) genera su propio `useId()`, lo pasa
	 * acá, y reusa ESE MISMO valor directamente en el `aria-labelledby` de su propio Trigger --
	 * simple hand-off de prop, sin Context (ver la sección "Design correction" de este plan).
	 */
	labelId?: string;

	/**
	 * Override manual de "requerido" -- muestra un asterisco tinteado junto al label + `aria-required`
	 * en el `<fieldset>` real (D-24). `Fieldset` hoy no tiene acceso directo al schema Zod del campo
	 * (sólo al `FormControl` resuelto), así que la derivación automática vía `isSchemaRequired`
	 * (`./helper`) queda fuera de alcance de este plan -- este prop es el ÚNICO mecanismo disponible.
	 * Un rich field padre (Select/Combobox/DatePicker/...) que sí conoce su schema puede resolverlo con
	 * `isSchemaRequired(schema)` y pasarlo acá.
	 */
	required?: boolean;
};

export function Fieldset({
	className,
	name,
	control,
	variant,
	size,
	color = "default",
	labelPosition = "outside",
	label,
	mode = "on-any",
	infoTip,
	errorTip,
	startContent,
	endContent,
	blockedLabel = false,
	active,
	labelId: labelIdProp,
	required,
	ref,
	children,
	...props
}: FieldsetProps) {
	const controlContext = useControlContext<ControlStore>(name || "");
	const resolvedControl = control ?? controlContext ?? emptyControlStore;
	// D-09: `useId()` incondicional (los hooks de React no pueden ser condicionales) -- se descarta
	// cuando el caller provee `labelId` explícito.
	const generatedLabelId = React.useId();
	const labelId = labelIdProp ?? generatedLabelId;
	// D-05: selector explícito sobre las 5 keys que este componente realmente lee -- evita re-render
	// en cada cambio de cualquier otra key de FormControl (ej. status/isValid) que Fieldset ignora.
	const state = useStore(
		resolvedControl,
		useShallow((s) => ({ error: s.error, isTouched: s.isTouched, isDirty: s.isDirty, value: s.value, isDisabled: s.isDisabled })),
	);

	// Mismo ladder que el default de `mode` en FieldError (field-error.tsx) -- duplicado deliberado,
	// no extraído a un helper compartido (el módulo no tiene ese precedente hoy, D-06 no lo pide).
	const showError = resolveShowError(mode, state);

	const hasVisibleError = Boolean(state.error) && showError;
	const resolvedColor = resolveColor(color, showError, state);

	// Error XOR info: info sólo se calcula/renderiza cuando NO hay error visible.
	const infoContent = !hasVisibleError && (typeof infoTip === "function" ? infoTip(state) : infoTip);

	// D-06: `0`/arrays/`Date`/objetos (incluido el shape `{from,to}` vacío de un DateRangePicker)
	// cuentan correctamente -- ver `hasFieldValue` (./helper).
	const hasValue = hasFieldValue(state.value);
	const isLabelFloating = Boolean(blockedLabel) || hasValue;

	// Mismo default que `defaultVariants.size` de `fieldsetVariants` (variants.ts) -- necesitamos el
	// tamaño resuelto acá para la rama JS (nunca cva compound variant, D-09) del notch de size="sm".
	const resolvedSize: FieldSize = size ?? "md";

	// Notch real de borde (recorte vía <legend>): sólo aplica a `inside` + `sm` + una variant CON
	// borde superior. `underline` no tiene borde arriba -- su label flota dentro del padding, igual
	// que md/lg.
	const hasNotch = labelPosition === "inside" && resolvedSize === "sm";

	return (
		<div
			ref={ref}
			data-disabled={state.isDisabled || undefined}
			className={cn("flex flex-col gap-2xs border-0 p-0 data-disabled:pointer-events-none data-disabled:opacity-50", className)}
			{...props}
		>
			<label className="flex flex-col gap-2xs">
				{labelPosition === "outside" && label && (
					<span id={labelId} className="px-2xs text-label text-foreground/70">
						{label}
						{required && (
							<span className={cn("ml-2xs", hasVisibleError ? "text-danger" : "text-(--ui-bg)")} aria-hidden>
								*
							</span>
						)}
					</span>
				)}

				<fieldset
					name={name}
					data-has-error={hasVisibleError || undefined}
					data-floating={isLabelFloating || undefined}
					data-active={active || undefined}
					aria-required={required || undefined}
					className={cn(fieldsetVariants({ variant, size, labelPosition, notch: hasNotch }), `color-${resolvedColor}`)}
				>
					{hasNotch && label && (
						<legend
							aria-hidden
							className={cn(
								"float-none h-0 w-auto max-w-[0.01px] overflow-hidden p-0 transition-[max-width] duration-(--duration-fast) ease-standard",
								"group-focus-within:max-w-full group-data-[floating=true]:max-w-full",
							)}
						>
							<span className="inline-block px-2xs text-label opacity-0">{label}</span>
						</legend>
					)}

					{labelPosition === "inside" && label && (
						<span id={labelId} className={fieldFloatingLabelVariants({ variant, size: resolvedSize, notch: hasNotch })}>
							{label}
							{required && (
								<span className={cn("ml-2xs", hasVisibleError ? "text-danger" : "text-(--ui-bg)")} aria-hidden>
									*
								</span>
							)}
						</span>
					)}

					<div className={cn("flex items-center gap-sm", labelPosition === "inside" && fieldContentRevealVariants({ size: resolvedSize }))}>
						{startContent && <span className="shrink-0 text-(--ui-bg)">{startContent}</span>}
						<div className="min-w-0 text-current flex-1">{children}</div>
						{endContent && <span className="shrink-0 text-(--ui-bg)">{endContent}</span>}
					</div>
				</fieldset>
			</label>

			{hasVisibleError ? (
				<FieldError store={resolvedControl} mode={mode} errorTip={errorTip} className="block text-label text-danger" />
			) : (
				infoContent && <p className="text-label text-foreground/60">{infoContent}</p>
			)}
		</div>
	);
}
