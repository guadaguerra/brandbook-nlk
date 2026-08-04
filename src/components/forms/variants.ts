import { cva, cx } from "class-variance-authority";
import { FieldLabelPosition, FieldSize, FieldVariant } from "./types";

export const DEFAULT_VARIANT: FieldVariant = "solid";

export const DEFAULT_SIZE: FieldSize = "md";

export const DEFAULT_LABEL_POSITION: FieldLabelPosition = "outside";

export const fieldsetVariants = cva(
	cx("group relative flex flex-col min-w-0 transition-all duration-(--duration-fast) ease-standard", "selection:bg-(--ui-bg) selection:text-(--ui-fg)"),
	{
		variants: {
			variant: {
				solid: cx(
					"rounded-xl border border-transparent shadow-md",
					"bg-element hover:bg-element/80",
					"hover:ring-1 hover:ring-(--ui-divider)/60 hover:ring-offset-2 hover:ring-offset-background hover:focus-within:ring-(--ui-divider) hover:focus-within:ring-2",
					"focus-within:ring-2 focus-within:ring-(--ui-divider) focus-within:ring-offset-2 focus-within:ring-offset-background",
					// D-08: `active` prop (popup portaleado abierto sin foco DOM real) mirrorea el mismo ring que focus-within.
					"data-[active=true]:ring-2 data-[active=true]:ring-(--ui-divider) data-[active=true]:ring-offset-2 data-[active=true]:ring-offset-background",
				),
				underline: cx(
					"rounded-t-md rounded-b-xs border-b-2 border-divider",
					"bg-element hover:bg-element/80",
					"hover:border-(--ui-bg)/60 focus-within:border-(--ui-bg) hover:focus-within:border-(--ui-bg)",
					"data-[has-error=true]:border-danger/60 data-[has-error=true]:focus-within:border-danger",
					// D-08: sin ring en ningún otro estado de esta variant -- mirrorea el borde, no un ring.
					"data-[active=true]:border-(--ui-bg)",
				),

				outline: cx(
					"rounded-xl border border-transparent",
					"ring-1 ring-divider bg-transparent hover:ring-(--ui-divider)/60",
					"focus-within:ring-2 focus-within:ring-(--ui-divider) focus-within:ring-offset-2 focus-within:ring-offset-background hover:focus-within:ring-(--ui-divider) focus-within:data-[has-error=true]:ring-2",
					"data-[has-error=true]:ring-1 data-[has-error=true]:ring-danger data-[has-error=true]:ring-offset-2 data-[has-error=true]:ring-offset-background",
					// D-08
					"data-[active=true]:ring-2 data-[active=true]:ring-(--ui-divider) data-[active=true]:ring-offset-2 data-[active=true]:ring-offset-background",
				),
				soft: cx(
					"rounded-xl border border-transparent",
					"bg-(--ui-bg)/15 hover:bg-(--ui-bg)/25 focus-within:bg-(--ui-bg)/25",
					// D-08
					"data-[active=true]:bg-(--ui-bg)/25",
				),
				glass: cx(
					"rounded-xl shadow-sm backdrop-blur-md",
					"bg-linear-to-tr from-(--ui-bg)/15 to-(--ui-bg)/35 hover:to-(--ui-bg)/40",
					"border border-(--ui-bg)/20 hover:border-(--ui-bg)/30",
					"focus-within:to-(--ui-bg)/50 focus-within:hover:to-(--ui-bg)/50 focus-within:hover:border-(--ui-bg)/30",
					// D-08
					"data-[active=true]:to-(--ui-bg)/50 data-[active=true]:border-(--ui-bg)/30",
				),
			},
			size: {
				sm: "min-h-8 gap-2xs px-md py-xs",
				md: "min-h-10 gap-xs px-md py-sm",
				lg: "min-h-11 gap-sm px-md py-md",
			},
			labelPosition: { outside: "", inside: "" },
			notch: { true: "", false: "" },
		},
		// Banda superior reservada para el label flotante en reposo (labelPosition="inside" sin
		// notch), en AMBOS estados (reposo y flotando) para que la altura del box no salte al
		// enfocar. Cuando `notch` es true (sólo `size="sm"` + variant con borde) el `<legend>` vive en
		// flujo pero colapsado a `h-0` -- no aporta banda propia, así que ninguna entrada matchea acá
		// (sin override de padding, el label resting usa el `py-*` nativo de `sm`).
		compoundVariants: [
			{ labelPosition: "inside", notch: true, size: "sm", class: "pt-sm pb-xs" },
			{ labelPosition: "inside", notch: false, size: "md", class: "pt-lg" },
			{ labelPosition: "inside", notch: false, size: "lg", class: "pt-xl" },
		],
		defaultVariants: { variant: DEFAULT_VARIANT, size: DEFAULT_SIZE, labelPosition: DEFAULT_LABEL_POSITION, notch: false },
	},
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
				class: cx("top-lg left-md", "group-focus-within:top-2xs group-focus-within:text-label", "group-data-[floating=true]:top-2xs group-data-[floating=true]:text-label"),
			},
			{
				size: "md",
				notch: false,
				class: cx("top-lg left-md", "group-focus-within:top-2xs group-focus-within:text-label", "group-data-[floating=true]:top-2xs group-data-[floating=true]:text-label"),
			},
			{
				size: "lg",
				notch: false,
				class: cx("top-xl left-md", "group-focus-within:top-xs group-focus-within:text-label", "group-data-[floating=true]:top-xs group-data-[floating=true]:text-label"),
			},
			{
				size: "sm",
				notch: true,
				class: cx(
					"top-sm left-md",
					"group-focus-within:-top-2xs group-focus-within:-translate-y-1/2 group-focus-within:px-2xs",
					"group-data-[floating=true]:-top-2xs group-data-[floating=true]:-translate-y-1/2 group-data-[floating=true]:px-2xs",
				),
			},
			{
				notch: true,
				variant: ["solid", "outline"],
				class: cx(
					"group-focus-within:text-label group-data-[floating=true]:text-label",
					"group-focus-within:bg-(--ui-bg) group-focus-within:text-(--ui-fg)",
					"group-focus-within:ring-1 group-focus-within:ring-background",
					"group-data-[floating=true]:bg-(--ui-bg) group-data-[floating=true]:text-(--ui-fg)",
					"group-data-[floating=true]:ring-1 group-data-[floating=true]:ring-background",
				),
			},
			{
				notch: true,
				variant: "underline",
				class: cx(
					"group-focus-within:top-0 group-data-[floating=true]:top-0",
					"group-focus-within:text-label group-focus-within:bg-element group-focus-within:text-foreground",
					"group-data-[floating=true]:text-label group-data-[floating=true]:bg-element group-data-[floating=true]:text-foreground",
				),
			},
			{
				notch: true,
				variant: "soft",
				class: cx(
					"group-focus-within:top-0 group-data-[floating=true]:top-0",
					"group-focus-within:text-label group-focus-within:bg-(--ui-bg)/15 group-focus-within:text-(--ui-bg) group-focus-within:backdrop-blur-2xl",
					"group-data-[floating=true]:text-label group-data-[floating=true]:bg-(--ui-bg)/15 group-data-[floating=true]:text-(--ui-bg) group-data-[floating=true]:backdrop-blur-2xl",
				),
			},
			{
				notch: true,
				variant: "glass",
				class: cx(
					"group-focus-within:top-0 group-data-[floating=true]:top-0",
					"group-focus-within:text-label group-data-[floating=true]:text-label",
					"group-focus-within:backdrop-blur-2xl group-data-[floating=true]:backdrop-blur-2xl",
					"group-focus-within:text-(--ui-fg) group-data-[floating=true]:text-(--ui-fg)",
					"group-focus-within:bg-linear-to-t group-focus-within:from-(--ui-bg)/30 group-focus-within:to-(--ui-bg)/50 group-focus-within:from-50% group-focus-within:to-50%",
					"group-data-[floating=true]:bg-linear-to-t group-data-[floating=true]:from-(--ui-bg)/30 group-data-[floating=true]:to-(--ui-bg)/50 group-data-[floating=true]:from-50% group-data-[floating=true]:to-50%",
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

export const textFieldVariants = cva("w-full bg-transparent text-body  focus-visible:outline-none", {
	variants: {
		variant: {
			solid: "text-foreground placeholder:text-foreground/40 group-data-[has-error=true]:text-danger group-data-[has-error=true]:placeholder:text-danger/70",
			underline: "text-foreground placeholder:text-foreground/40 group-data-[has-error=true]:text-danger group-data-[has-error=true]:placeholder:text-danger/70",
			outline: "text-foreground placeholder:text-foreground/40 group-data-[has-error=true]:text-danger group-data-[has-error=true]:placeholder:text-danger/70",
			soft: "text-(--ui-bg) placeholder:text-(--ui-bg)/60",
			glass: "text-(--ui-bg) placeholder:text-(--ui-bg)/60",
		},
	},
});
