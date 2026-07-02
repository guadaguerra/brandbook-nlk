import { ColorUI, VariantUI } from "@/types/ui";
import { cva, cx } from "class-variance-authority";

export type TooltipVariant = Exclude<VariantUI, "soft">;

export type TooltipColor = ColorUI;

export type TooltipAnimation = "scale" | "zoom" | "fade" | "none";

const TOOLTIP_ANIMATIONS = {
	scale: cx(
		"transition-[opacity,transform] duration-(--duration-fast) ease-(--ease-standard)",
		"starting:opacity-0 starting:scale-95 data-[closed]:opacity-0 data-[closed]:scale-95",
		"motion-reduce:transition-none",
	),
	zoom: cx(
		"transition-[opacity,transform] duration-(--duration-base) ease-(--ease-emphasized)",
		"starting:opacity-0 starting:scale-90 data-[closed]:opacity-0 data-[closed]:scale-90",
		"motion-reduce:transition-none",
	),
	fade: cx("transition-opacity duration-(--duration-fast) ease-(--ease-standard)", "starting:opacity-0 data-[closed]:opacity-0", "motion-reduce:transition-none"),
	none: "",
} as const;

export const tooltipVariants = cva(
	// Scale originates from the anchor (Base UI exposes --transform-origin on the positioner subtree).
	// Animation classes are appended per-instance from TOOLTIP_ANIMATIONS (see the component).
	cx("relative z-10 w-max min-w-min max-w-[256px] select-none rounded-md px-sm py-xs text-label leading-snug shadow-md", "origin-(--transform-origin)"),
	{
		variants: {
			variant: {
				solid: "bg-(--ui-bg) text-(--ui-fg) shadow-sm shadow-(--ui-bg)",
				outline: "bg-surface text-(--ui-bg) border-2 border-(--ui-bg)",
				glass: "bg-(--ui-bg)/15 text-(--ui-bg) border-2 border-(--ui-bg)/25 backdrop-blur-md",
			},
			animate: {
				scale: TOOLTIP_ANIMATIONS.scale,
				zoom: TOOLTIP_ANIMATIONS.zoom,
				fade: TOOLTIP_ANIMATIONS.fade,
				none: TOOLTIP_ANIMATIONS.none,
			},
		},
		defaultVariants: { variant: "solid", animate: "scale" },
	},
);

// Arrow: a rotated square reusing the popup surface so it always matches. Base UI centers it on the
// cross axis; the data-[side] offsets push it half-out of the matching popup edge, and the popup
// (z-10) paints over the inner half leaving a clean tip. The square is symmetric — no per-side rotation.
// Its scale composes with the rotate (Tailwind merges both into one transform); the animation preset
// is appended per-instance (same one the popup gets) so the tip animates in lockstep with the bubble.
export const tooltipArrowVariants = cva(
	cx(
		"absolute size-2 rotate-45 rounded-[2px]",
		// Perpendicular offset: push the tip half-out of the matching popup edge.
		"data-[side=top]:bottom-[-4px] data-[side=bottom]:top-[-4px] data-[side=left]:right-[-4px] data-[side=right]:left-[-4px]",
		// Align the tip to the tooltip's start/end edge instead of floating-ui's anchor-centered default
		// (which drifts to the far edge when the trigger is wider than the bubble). center keeps the default.
		// `!` beats Base UI's inline left/top; the `*-auto!` clears the inline value on the end side.
		"data-[side=top]:data-[align=start]:left-sm! data-[side=top]:data-[align=end]:left-auto! data-[side=top]:data-[align=end]:right-sm!",
		"data-[side=bottom]:data-[align=start]:left-sm! data-[side=bottom]:data-[align=end]:left-auto! data-[side=bottom]:data-[align=end]:right-sm!",
		"data-[side=left]:data-[align=start]:top-sm! data-[side=left]:data-[align=end]:top-auto! data-[side=left]:data-[align=end]:bottom-sm!",
		"data-[side=right]:data-[align=start]:top-sm! data-[side=right]:data-[align=end]:top-auto! data-[side=right]:data-[align=end]:bottom-sm!",
	),
	{
		variants: {
			variant: {
				solid: "bg-(--ui-bg) shadow-sm shadow-(--ui-bg)",
				outline: "bg-surface border-2 border-(--ui-bg)",
				glass: "bg-(--ui-bg)/15 border-2 border-(--ui-bg)/25 backdrop-blur-md",
			},
			animate: {
				scale: TOOLTIP_ANIMATIONS.scale,
				zoom: TOOLTIP_ANIMATIONS.zoom,
				fade: TOOLTIP_ANIMATIONS.fade,
				none: TOOLTIP_ANIMATIONS.none,
			},
		},
		defaultVariants: { variant: "solid", animate: "scale" },
	},
);
