import { cva } from "class-variance-authority";

// Separator: sin ejes color/variant -- solo orientation. Divide contenido con el token
// --color-divider (mismo que consume DropdownSeparator, D-14).
export const separatorVariants = cva("shrink-0 bg-divider", {
	variants: {
		orientation: {
			horizontal: "h-px w-full",
			vertical: "h-full w-px",
		},
	},
	defaultVariants: {
		orientation: "horizontal",
	},
});
