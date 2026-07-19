import { cva } from "class-variance-authority";

// Root: track. `p-0.5` reserva el inset que el thumb usa para calcular su recorrido -- cada tamaño
// mantiene esa misma matemática (track width - 2*inset - thumb size = translate-x del thumb).
export const switchRootVariants = cva(
	"inline-flex shrink-0 items-center rounded-full p-0.5 transition-colors duration-(--duration-fast) data-[checked]:bg-(--ui-bg) data-[unchecked]:bg-divider data-disabled:opacity-50 data-disabled:pointer-events-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-(--ui-divider)",
	{
		variants: {
			size: {
				sm: "h-4 w-7",
				md: "h-5 w-9",
				lg: "h-6 w-11",
			},
		},
		defaultVariants: { size: "md" },
	},
);

// Thumb: `translate-x-{n}` coincide con el número de `size-{n}` en cada tamaño -- resultado de
// restar el inset (`p-0.5` x2 = 4px) y el propio ancho del thumb al ancho del track.
export const switchThumbVariants = cva("block rounded-full bg-(--color-light) shadow-sm transition-transform duration-(--duration-fast)", {
	variants: {
		size: {
			sm: "size-3 data-[checked]:translate-x-3",
			md: "size-4 data-[checked]:translate-x-4",
			lg: "size-5 data-[checked]:translate-x-5",
		},
	},
	defaultVariants: { size: "md" },
});
