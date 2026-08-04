import { cva, cx } from "class-variance-authority";

const DEFAULT_SIZE = "md";

const DEFAULT_VARIANT = "glass";

// Mismo scale que `checkboxRootVariants` pero `rounded-full` (item de radio, no de checkbox) y sin
// el eje `indeterminate` (Radio.Root no lo expone -- ver RadioRoot.d.ts, leído en planning).
export const radioRootVariants = cva(
	cx(
		"relative inline-flex items-center justify-center rounded-full p-px",
		"after:absolute after:content-['']",
		"data-disabled:opacity-50 data-disabled:pointer-events-none",
		"transition-all duration-(--duration-fast)",
	),
	{
		variants: {
			variant: {
				solid: cx(
					"bg-element group-hover:bg-element/80 border border-transparent shadow-xs",
					"group-data-[has-error=true]:border-danger!",
					"data-checked:border-(--ui-bg) data-indeterminate:border-(--ui-bg)",
					"focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-(--ui-divider) focus-visible:ring-offset-2 focus-visible:ring-offset-background",
				),
				outline: cx(
					"bg-transparent border border-transparent",
					"ring-1 ring-divider group-hover:ring-(--ui-bg)",
					"group-data-[has-error=true]:ring-danger!",
					"data-checked:ring-(--ui-bg) data-indeterminate:ring-(--ui-bg)",
					"focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-(--ui-divider) focus-visible:ring-offset-1 focus-visible:ring-offset-background",
				),
				soft: cx(
					"border border-transparent",
					"bg-(--ui-bg)/15 group-hover:bg-(--ui-bg)/25",
					"group-data-[has-error=true]:border-danger",
					"data-checked:border-(--ui-bg) data-indeterminate:border-(--ui-bg)",
					"focus-visible:outline-none focus-visible:bg-(--ui-bg)/25",
				),
				glass: cx(
					"backdrop-blur-md shadow-sm",
					"bg-linear-to-br from-(--ui-bg)/5 to-(--ui-bg)/5 group-hover:from-(--ui-bg)/15 group-hover:to-(--ui-bg)/35",
					"group-data-[has-error=true]:border-danger/40",
					"border border-(--ui-bg)/25 group-hover:border-(--ui-bg)/40",
					"data-checked:from-(--ui-bg)/15 data-indeterminate:from-(--ui-bg)/15 data-checked:to-(--ui-bg)/40 data-indeterminate:to-(--ui-bg)/40",
					"data-checked:border-(--ui-bg)/40 data-indeterminate:border-(--ui-bg)/40",
					"focus-visible:outline-none focus-visible:border-(--ui-bg)!",
				),
			},
			// `after:-inset-*` (D-11): hit-area invisible que empuja el área táctil a ≥44x44px sin
			// engordar el dot visual -- mismo mecanismo que Chip/Pagination.
			size: {
				sm: "size-3.5 after:-inset-4",
				md: "size-4 after:-inset-3.5",
				lg: "size-5 after:-inset-3",
			},
		},
		defaultVariants: { size: DEFAULT_SIZE, variant: DEFAULT_VARIANT },
	},
);

// Dot interno relleno cuando el item está seleccionado.
export const radioIndicatorDotVariants = cva("rounded-full", {
	variants: {
		variant: {
			solid: "bg-(--ui-bg) text-(--ui-fg)",
			outline: "bg-(--ui-bg)/15 text-(--ui-bg)",
			soft: "bg-(--ui-bg) text-(--ui-bg)",
			glass: "bg-(--ui-bg)/50",
		},
		size: {
			sm: "size-1.5",
			md: "size-2",
			lg: "size-2.5",
		},
	},
	defaultVariants: { size: DEFAULT_SIZE, variant: DEFAULT_VARIANT },
});
