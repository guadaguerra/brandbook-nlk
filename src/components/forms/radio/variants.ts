import { cva } from "class-variance-authority";

// Mismo scale que `checkboxRootVariants` pero `rounded-full` (item de radio, no de checkbox) y sin
// el eje `indeterminate` (Radio.Root no lo expone -- ver RadioRoot.d.ts, leído en planning).
export const radioRootVariants = cva(
	"inline-flex items-center justify-center rounded-full border border-divider data-[checked]:bg-(--ui-bg) data-[checked]:border-(--ui-bg) data-disabled:opacity-50 data-disabled:pointer-events-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-(--ui-divider) transition-colors duration-(--duration-fast)",
	{
		variants: {
			size: {
				sm: "size-3.5",
				md: "size-4",
				lg: "size-5",
			},
		},
		defaultVariants: { size: "md" },
	},
);

// Dot interno relleno cuando el item está seleccionado.
export const radioIndicatorDotVariants = cva("rounded-full bg-(--ui-fg)", {
	variants: {
		size: {
			sm: "size-1.5",
			md: "size-2",
			lg: "size-2.5",
		},
	},
	defaultVariants: { size: "md" },
});
