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

	// Mismo default que `defaultVariants.variant` de `fieldsetVariants` -- necesitamos la variant
	// resuelta acá para descartar `underline` del notch (no tiene borde superior que recortar).
	const resolvedVariant: FieldVariant = variant ?? "solid";

	// Notch real de borde (recorte vía <legend>): sólo aplica a `inside` + `sm` + una variant CON
	// borde superior. `underline` no tiene borde arriba -- su label flota dentro del padding, igual
	// que md/lg.
	const hasNotch = labelPosition === "inside" && resolvedSize === "sm" && resolvedVariant !== "underline";

	// Banda superior reservada para el label flotante en reposo, en AMBOS estados (reposo y
	// flotando) para que la altura del box no salte al enfocar. Con `hasNotch` el `<legend>` vive en
	// flujo pero colapsado a `h-0` (ver comentario junto al `<legend>` más abajo) -- no aporta banda
	// propia, así que el label resting ahí usa el `py-*` NATIVO del box (`top-xs`, ver
	// `floatingLabelClasses`) en vez de un `pt-*` extra. En el resto de los casos `inside`, un `pt-*`
	// posterior gana sobre el `pt` que trae `py-*` de `fieldsetVariants` (tailwind-merge resuelve el
	// conflicto de padding-top sin tocar padding-bottom, que sigue viniendo de `py-*`).
	const insidePtClass =
		labelPosition === "inside" && !hasNotch
			? resolvedSize === "sm"
				? "pt-lg" // sm + underline -- el único caso "sm" sin notch
				: resolvedSize === "md"
					? "pt-xl"
					: "pt-2xl" // lg
			: undefined;

	// `variant="solid"` pinta el box con `bg-(--ui-bg)` A OPACIDAD PLENA (variants.ts) -- un label en
	// `text-(--ui-bg)` ahí sería texto invisible sobre fondo del mismo color. El resto de las
	// variants (soft/glass tintadas, outline/underline transparentes) sí legen bien en
	// `text-(--ui-bg)`. `--ui-fg` es exactamente el par de D-09 pensado para texto SOBRE `--ui-bg`.
	const restingLabelColor = resolvedVariant === "solid" ? "text-(--ui-fg)" : "text-(--ui-bg)";

	// Label flotante de `labelPosition="inside"`: `group-focus-within:` (foco) y
	// `group-data-[floating=true]:` (valor u `blockedLabel`, leído del `data-floating` del box -- ver
	// más abajo) SIEMPRE apuntan al MISMO destino visual. En reposo el label ocupa exactamente la
	// banda donde arrancaría el texto del input -- para los casos con `insidePtClass` (md/lg, sm +
	// underline) ese offset coincide con el propio `pt-*` reservado (mismo valor). `hasNotch` NO
	// reserva `pt-*` (el <legend> vive en flujo con `h-0`, sin aportar alto) -- ahí el offset debe
	// coincidir en cambio con el `py-*` PROPIO de `sm` en `fieldsetVariants` (`top-xs` = padding-top
	// nativo de `sm`), o el label arranca más abajo de lo que el box mide y desborda por el fondo.
	// El contenido (`startContent`+`children`+`endContent`) queda oculto en esa misma banda vía
	// `contentRevealClasses`, eliminando la superposición "solid" + "solid" del centrado vertical
	// anterior (`top-1/2 -translate-y-1/2` sobre todo el box).
	const floatingLabelClasses = cn(
		"pointer-events-none absolute left-0 rounded-sm bg-transparent text-body transition-[top,font-size,background-color,color,padding-inline] duration-(--duration-fast) ease-standard",
		restingLabelColor,
		hasNotch ? "top-xs" : resolvedSize === "sm" ? "top-lg" : resolvedSize === "md" ? "top-xl" : "top-2xl",
		hasNotch
			? // A caballo del borde superior, dentro del hueco que abre el <legend> -- chip del color
				// ACTIVO del componente: `bg-(--ui-bg) text-(--ui-fg)` (mismo par de D-09 que usa el
				// borde activo, cada utilidad prefijada por variant abajo -- Tailwind escanea el
				// código fuente por token literal, así que cada clase necesita su propio prefijo).
				// `resolvedColor` ya vira a "danger" con error visible, y `.color-danger` re-apunta esos
				// mismos tokens -- el chip y el recorte siguen el estado de error gratis.
				cn(
					"group-focus-within:top-0 group-focus-within:-translate-y-1/2 group-focus-within:text-label group-focus-within:px-2xs group-focus-within:bg-(--ui-bg) group-focus-within:text-(--ui-fg)",
					"group-data-[floating=true]:top-0 group-data-[floating=true]:-translate-y-1/2 group-data-[floating=true]:text-label group-data-[floating=true]:px-2xs group-data-[floating=true]:bg-(--ui-bg) group-data-[floating=true]:text-(--ui-fg)",
				)
			: resolvedSize === "sm" // sm + underline: sin borde superior que recortar, sin chip.
				? cn("group-focus-within:top-2xs group-focus-within:text-label", "group-data-[floating=true]:top-2xs group-data-[floating=true]:text-label")
				: resolvedSize === "md"
					? cn("group-focus-within:top-xs group-focus-within:text-label", "group-data-[floating=true]:top-xs group-data-[floating=true]:text-label")
					: cn("group-focus-within:top-sm group-focus-within:text-label", "group-data-[floating=true]:top-sm group-data-[floating=true]:text-label"), // lg
	);

	// Revela el contenido (`startContent`+`children`+`endContent`) recién cuando el label flota -- en
	// reposo queda en `opacity-0` (NUNCA `hidden`/`display:none`, para que el box no cambie de alto)
	// ocupando la misma banda donde reposa el label flotante. Distancia de traslado por tamaño =
	// mismo token que el `gap-*` de ese tamaño en `fieldsetVariants` (reuso deliberado).
	const contentRevealClasses = cn(
		"transition-[opacity,transform] duration-(--duration-fast) ease-standard opacity-0",
		"group-focus-within:opacity-100 group-focus-within:translate-y-0 group-data-[floating=true]:opacity-100 group-data-[floating=true]:translate-y-0",
		resolvedSize === "sm" ? "translate-y-2xs" : resolvedSize === "md" ? "translate-y-xs" : "translate-y-sm",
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
				    encoger dentro de la columna flex. `data-floating` vive acá (el box ya es el `.group`
				    vía `fieldsetVariants`) -- un único atributo en el ancestro común, consumido por los
				    tres hijos que lo necesitan (legend, span visible, div de contenido) vía
				    `group-data-[floating=true]:*`, sin duplicar el flag ni arriesgar desincronización. */}
				<fieldset data-floating={isLabelFloating || undefined} className={cn(fieldsetVariants({ variant, size }), `color-${resolvedColor}`, "min-w-0", insidePtClass)}>
					{hasNotch && label && (
						// Técnica `NotchedOutline` (MUI): `width: auto` SIEMPRE (no animable) + `max-width`
						// animado de `0.01px` a `100%` (sí animable) -- el navegador interrumpe nativamente
						// el borde superior del <fieldset> justo donde está este <legend>. `overflow-hidden`
						// evita que el ghost desborde con el recorte cerrado; `float-none` neutraliza el
						// float que algún navegador aplica a legends por default (fix conocido de MUI);
						// `p-0` anula su padding default. `h-0` es CRÍTICO: un <legend> real (a diferencia
						// de un <div>) crea una "anonymous fieldset content box" que arranca DESPUÉS de su
						// alto en flujo, y desplaza tanto a los hijos absolutos (su containing block deja de
						// ser el borde del box) como el alto total del `<fieldset>` -- el recorte del borde
						// depende SÓLO del ancho del legend, nunca de su alto, así que colapsarlo a `h-0`
						// (con `overflow-hidden` reteniendo el ghost) neutraliza el desplazamiento sin tocar
						// el recorte. `aria-hidden` es obligatorio: el algoritmo de accname que computa el
						// nombre del control desde el <label> exterior recorre TODO su subárbol, y el texto
						// del ghost (aunque `opacity-0`) quedaría concatenado al del span visible ("solid
						// solid") -- `aria-hidden` excluye al legend (y a su subárbol) de ese cálculo. Efecto
						// colateral aceptado: el <fieldset> interno queda sin nombre accesible propio (rol
						// "group" anónimo), igual que el <fieldset> raíz tras Task 1.
						<legend
							aria-hidden
							className={cn(
								"float-none h-0 w-auto max-w-[0.01px] overflow-hidden p-0 transition-[max-width] duration-(--duration-fast) ease-standard",
								"group-focus-within:max-w-full group-data-[floating=true]:max-w-full",
							)}
						>
							{/* Ghost invisible: sólo existe para que el layout engine mida el ancho del
							    recorte. `px-2xs`/`text-label` DEBEN calzar con el span visible flotado para
							    que el ancho recortado coincida con el texto real. */}
							<span className="inline-block px-2xs text-label opacity-0">{label}</span>
						</legend>
					)}

					{labelPosition === "inside" && label && <span className={floatingLabelClasses}>{label}</span>}

					<div className={cn("flex items-center gap-sm", labelPosition === "inside" && contentRevealClasses)}>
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
