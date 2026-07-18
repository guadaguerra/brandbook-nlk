import { cva, cx } from "class-variance-authority";
import { FieldLabelPosition, FieldSize, FieldVariant } from "./types";

export const DEFAULT_VARIANT: FieldVariant = "solid";

export const DEFAULT_SIZE: FieldSize = "md";

export const DEFAULT_LABEL_POSITION: FieldLabelPosition = "outside";

/** El `<fieldset>` raíz -- layout vertical + reset nativo + estado disabled. */
export const fieldRootVariants = cva("flex flex-col gap-2xs border-0 p-0 disabled:pointer-events-none disabled:opacity-60");

/** El `<label>` wrapper que asocia implícitamente el span visible con el control interno (cualquier `labelPosition`). */
export const fieldLabelWrapVariants = cva("flex flex-col gap-2xs");

/** Label visible cuando `labelPosition="outside"`. */
export const fieldOutsideLabelVariants = cva("px-2xs text-label text-foreground/70");

export const fieldsetVariants = cva(cx("group relative flex flex-col min-w-0 transition-all duration-(--duration-fast) ease-standard"), {
	variants: {
		// Cada variant declara su propio radio de esquina -- mismo patrón que `tabListVariants`
		// (`src/components/tabs/variants.ts`), nunca heredado del string base compartido.
		variant: {
			solid: cx(
				"rounded-xl shadow-md",
				"bg-surface hover:brightness-110",
				"focus-within:ring-2 focus-within:ring-(--ui-bg) focus-within:ring-offset-2 focus-within:ring-offset-background",
			),
			soft: cx("rounded-xl", "bg-(--ui-bg)/15 hover:bg-(--ui-bg)/20 focus-within:bg-(--ui-bg)/20"),
			outline: cx(
				"rounded-xl",
				"ring-1 ring-divider bg-transparent hover:ring-(--ui-bg)/60",
				"focus-within:ring-2 focus-within:ring-(--ui-bg) focus-within:ring-offset-2 focus-within:ring-offset-background hover:focus-within:ring-(--ui-bg)",
			),
			glass: cx(
				"rounded-xl shadow-sm hover:shadow-md backdrop-blur-md",
				"border border-(--ui-bg)/20 bg-(--ui-bg)/10",
				"focus-within:ring-2 focus-within:ring-(--ui-bg) focus-within:ring-offset-2 focus-within:ring-offset-background hover:focus-within:ring-(--ui-bg)",
			),
			underline: cx("rounded-t-lg bg-surface border-b-2 border-divider hover:border-(--ui-bg)/60 focus-within:border-(--ui-bg) hover:focus-within:border-(--ui-bg)"),
		},
		size: {
			sm: "gap-2xs px-sm py-xs",
			md: "gap-xs px-md py-sm",
			lg: "gap-sm px-lg py-md",
		},
		// Vacíos a propósito -- D-2 (compoundVariants es la herramienta correcta para el cruce
		// size × labelPosition × notch, mismo patrón que `paginationItemVariants`). Declarar
		// contenido real acá Y en compoundVariants para el mismo eje concatenaría ambos strings
		// (cva nunca reemplaza), produciendo tokens `pt-*` en conflicto.
		labelPosition: { outside: "", inside: "" },
		notch: { true: "", false: "" },
	},
	// Banda superior reservada para el label flotante en reposo (labelPosition="inside" sin
	// notch), en AMBOS estados (reposo y flotando) para que la altura del box no salte al
	// enfocar. Cuando `notch` es true (sólo `size="sm"` + variant con borde) el `<legend>` vive en
	// flujo pero colapsado a `h-0` -- no aporta banda propia, así que ninguna entrada matchea acá
	// (sin override de padding, el label resting usa el `py-*` nativo de `sm`).
	compoundVariants: [
		/* { labelPosition: "inside", notch: false, size: "sm", class: "pt-lg" }, */
		{ labelPosition: "inside", notch: false, size: "md", class: "pt-lg" },
		{ labelPosition: "inside", notch: false, size: "lg", class: "pt-xl" },
	],
	defaultVariants: { variant: DEFAULT_VARIANT, size: DEFAULT_SIZE, labelPosition: DEFAULT_LABEL_POSITION, notch: false },
});

// Técnica MUI NotchedOutline: el <legend> nativo recorta el borde superior según SU propio ancho
// renderizado -- `width: auto` siempre, `max-width` animado de 0.01px a 100% en foco/floating.
// `h-0` colapsa su alto de flujo (un <legend> con alto natural desplaza el "anonymous fieldset
// content box" que sirve de containing block a los descendientes absolutos -- ver 260716-1jp).
// `overflow-hidden` retiene el texto ghost invisible que mide el ancho sin pintarlo.
export const fieldLegendVariants = cva(
	cx(
		"float-none h-0 w-auto max-w-[0.01px] overflow-hidden p-0 transition-[max-width] duration-(--duration-fast) ease-standard",
		"group-focus-within:max-w-full group-data-[floating=true]:max-w-full",
	),
);

// Label flotante de `labelPosition="inside"`: `group-focus-within:` (foco) y
// `group-data-[floating=true]:` (valor u `blockedLabel`) SIEMPRE apuntan al MISMO destino visual.
// En reposo el label ocupa exactamente la banda donde arrancaría el texto del input -- para los
// casos con `pt-*` reservado (md/lg, sm + underline) ese offset coincide con el propio `pt-*`. El
// caso `notch` no reserva `pt-*` (el <legend> vive en flujo con `h-0`) -- ahí el offset coincide en
// cambio con el `py-*` PROPIO de `sm` en `fieldsetVariants` (`top-xs`), o el label desborda por el
// fondo del box.
//
// D-3: ya NO hay swap de color por variant (el `restingLabelColor` de 260716-1jp se elimina). Ese
// bug existía porque `solid` era 100% opaco (`bg-(--ui-bg)` sin alpha) -- un label `text-(--ui-bg)`
// era texto invisible sobre fondo idéntico. `solid` pasó a `bg-(--ui-bg)/20` (mismo rango que
// `soft` /12 y `glass` /10, ambos ya legibles con `text-(--ui-bg)` sin swap) -- a esa opacidad es
// un tinte, no un fondo sólido, así que el caso que rompía contraste ya no existe.
export const fieldFloatingLabelVariants = cva(
	"pointer-events-none absolute rounded-sm bg-transparent text-body text-(--ui-bg) transition-[top,font-size,background-color,color,padding-inline] duration-(--duration-fast) ease-standard",
	{
		variants: {
			// Vacíos -- D-2, todo el posicionamiento vive en compoundVariants (evita el conflicto de
			// tokens `top-*` si un eje tuviera contenido real Y compoundVariants adicionales).
			variant: {
				solid: "",
				soft: "",
				outline: "",
				glass: "",
				underline: "",
			},
			size: { sm: "", md: "", lg: "" },
			notch: { true: "", false: "" },
		},
		compoundVariants: [
			{
				size: "sm",
				notch: false,
				class: "top-lg left-sm group-focus-within:top-2xs group-focus-within:text-label group-data-[floating=true]:top-2xs group-data-[floating=true]:text-label",
			},
			{
				size: "md",
				notch: false,
				class: "top-lg left-md group-focus-within:top-2xs group-focus-within:text-label group-data-[floating=true]:top-2xs group-data-[floating=true]:text-label",
			},
			{
				size: "lg",
				notch: false,
				class: "top-xl left-lg group-focus-within:top-xs group-focus-within:text-label group-data-[floating=true]:top-xs group-data-[floating=true]:text-label",
			},
			{
				size: "sm",
				notch: true,
				// A caballo del borde superior, dentro del hueco que abre el <legend> -- chip del color
				// ACTIVO del componente: `bg-(--ui-bg) text-(--ui-fg)` (mismo par de D-09 que usa el
				// borde activo, cada utilidad prefijada por variant -- Tailwind escanea el código fuente
				// por token literal, así que cada clase necesita su propio prefijo). `resolvedColor` ya
				// vira a "danger" con error visible, y `.color-danger` re-apunta esos mismos tokens -- el
				// chip y el recorte siguen el estado de error gratis.
				class: cx(
					"top-xs left-sm",
					"group-focus-within:top-0 group-focus-within:-translate-y-1/2 group-focus-within:px-2xs",
					"group-data-[floating=true]:top-0 group-data-[floating=true]:-translate-y-1/2 group-data-[floating=true]:px-2xs",
					"group-focus-within:text-label group-focus-within:bg-(--ui-bg) group-focus-within:text-(--ui-fg)",
					"group-data-[floating=true]:text-label group-data-[floating=true]:bg-(--ui-bg) group-data-[floating=true]:text-(--ui-fg)",
				),
			},
		],
		defaultVariants: { size: DEFAULT_SIZE, notch: false },
	},
);

// Revela el contenido (`startContent`+`children`+`endContent`) recién cuando el label flota -- en
// reposo queda en `opacity-0` (NUNCA `hidden`/`display:none`, para que el box no cambie de alto)
// ocupando la misma banda donde reposa el label flotante. Distancia de traslado por tamaño = mismo
// token que el `gap-*` de ese tamaño en `fieldsetVariants` (reuso deliberado).
export const fieldContentRevealVariants = cva(
	cx(
		"transition-[opacity,transform] duration-(--duration-fast) ease-standard opacity-0",
		"group-focus-within:opacity-100 group-focus-within:translate-y-0 group-data-[floating=true]:opacity-100 group-data-[floating=true]:translate-y-0",
	),
	{
		variants: {
			size: {
				sm: "translate-y-2xs",
				md: "translate-y-xs",
				lg: "translate-y-sm",
			},
		},
		defaultVariants: { size: DEFAULT_SIZE },
	},
);

/** Reusado tanto para `startContent` como `endContent`. */
export const fieldSideContentVariants = cva("shrink-0 text-(--ui-bg)");
