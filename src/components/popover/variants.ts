import { cva, cx } from "class-variance-authority";

// Presets de animación (duplicados deliberadamente respecto a Tooltip — cada primitive owns sus variantes).
// El scale nace del ancla: Base UI expone --transform-origin en el subtree del positioner.
const POPOVER_ANIMATIONS = {
	scale: cx(
		"transition-[opacity,transform] duration-(--duration-base) ease-emphasized",
		"data-starting-style:opacity-0 data-starting-style:scale-95 data-ending-style:opacity-0 data-ending-style:scale-95",
		"motion-reduce:transition-none motion-reduce:data-starting-style:scale-100 motion-reduce:data-ending-style:scale-100",
	),
	zoom: cx(
		"transition-[opacity,transform] duration-(--duration-base) ease-emphasized",
		"data-starting-style:opacity-0 data-starting-style:scale-90 data-ending-style:opacity-0 data-ending-style:scale-90",
		"motion-reduce:transition-none motion-reduce:data-starting-style:scale-100 motion-reduce:data-ending-style:scale-100",
	),
	fade: cx("transition-opacity duration-(--duration-base) ease-standard", "data-starting-style:opacity-0 data-ending-style:opacity-0", "motion-reduce:transition-none"),
	none: "",
} as const;

// Surface del popup (mismo eje que Dialog/Sheet/Dropdown): solid/soft/outline/glass. Sin size (el popup crece con su contenido).
// relative + z-10 para que el popup pinte sobre la mitad interna del arrow.
export const popoverPopupVariants = cva(cx("relative z-10 min-w-[12rem] rounded-md p-md shadow-lg origin-(--transform-origin)"), {
	variants: {
		variant: {
			solid: "bg-base text-foreground",
			soft: "bg-base text-foreground",
			outline: "bg-base text-foreground border-2 border-divider",
			glass: "bg-base/70 text-foreground backdrop-blur-md border border-divider/60",
		},
		animate: {
			scale: POPOVER_ANIMATIONS.scale,
			zoom: POPOVER_ANIMATIONS.zoom,
			fade: POPOVER_ANIMATIONS.fade,
			none: POPOVER_ANIMATIONS.none,
		},
	},
	defaultVariants: { variant: "solid", animate: "scale" },
});

// Arrow: cuadrado rotado que reusa la surface para matchear siempre. Base UI lo centra en el eje transversal;
// el offset data-[side] lo empuja medio-afuera del borde correspondiente y el popup (z-10) pinta sobre la
// mitad interna dejando una punta limpia. El cuadrado es simétrico — sin rotación por lado.
export const popoverArrowVariants = cva(
	cx(
		"absolute size-2 rotate-45 rounded-[2px]",
		"data-[side=top]:bottom-[-4px] data-[side=bottom]:top-[-4px] data-[side=left]:right-[-4px] data-[side=right]:left-[-4px]",
	),
	{
		variants: {
			variant: {
				solid: "bg-base",
				soft: "bg-base",
				outline: "bg-base border-2 border-divider",
				glass: "bg-base/70 border border-divider/60 backdrop-blur-md",
			},
		},
		defaultVariants: { variant: "solid" },
	},
);
