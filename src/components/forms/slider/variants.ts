import { cva, cx } from "class-variance-authority";

const DEFAULT_SIZE = "md";

// Track: recorrido base. Altura escala con `size` (D-09, mismo criterio que el resto de form
// fields). El color tenue de fondo lee `--ui-bg` heredado del `<fieldset>` ancestro -- `Fieldset`
// ya aplica la clase `color-{name}` en su propio elemento (D-15/D-16), así que Track/Indicator/
// Thumb NO reaplican esa clase, sólo consumen la var heredada (mismo mecanismo que
// `textFieldVariants`/`selectTriggerVariants`, que tampoco la reaplican por vivir dentro del box).
export const sliderTrackVariants = cva(
	cx("relative w-full rounded-full bg-(--ui-bg)/20", "data-disabled:opacity-50 data-disabled:pointer-events-none data-disabled:cursor-not-allowed"),
	{
		variants: {
			size: {
				sm: "h-1",
				md: "h-1.5",
				lg: "h-2",
			},
		},
		defaultVariants: { size: DEFAULT_SIZE },
	},
);

// Indicator: Base UI ya resuelve `position`/`insetInlineStart`/`width` (u `height` en vertical) vía
// inline style (SliderIndicator.js) -- las clases acá sólo aportan color + altura de fallback
// (mismo alto que el Track activo; `height:inherit` del inline style ya la cubre, esta clase es
// defensiva). NUNCA clases de posicionamiento -- pisarían el inline style con valores estáticos.
export const sliderIndicatorVariants = cva("rounded-full bg-(--ui-bg)", {
	variants: {
		size: {
			sm: "h-1",
			md: "h-1.5",
			lg: "h-2",
		},
	},
	defaultVariants: { size: DEFAULT_SIZE },
});

// Thumb: Base UI setea `position:absolute` + `translate` inline (SliderThumb.js) -- las clases acá
// nunca tocan posición/transform, sólo tamaño visual + hit-area invisible ≥44x44px (D-11) vía
// `after:-inset-*`, mismo mecanismo que `checkboxRootVariants`.
export const sliderThumbVariants = cva(
	cx(
		"block rounded-full bg-(--ui-bg) border-2 border-background shadow-sm",
		"after:absolute after:content-['']",
		"outline-none focus-visible:ring-2 focus-visible:ring-(--ui-divider) focus-visible:ring-offset-2 focus-visible:ring-offset-background",
		"transition-transform duration-(--duration-fast) ease-standard data-dragging:scale-110",
		"data-disabled:opacity-50 data-disabled:pointer-events-none data-disabled:cursor-not-allowed",
	),
	{
		variants: {
			size: {
				sm: "size-4 after:-inset-3.5",
				md: "size-5 after:-inset-3",
				lg: "size-6 after:-inset-2.5",
			},
		},
		defaultVariants: { size: DEFAULT_SIZE },
	},
);
