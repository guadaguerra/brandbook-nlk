import { cva } from "class-variance-authority";
import { SheetSide, SheetSize, SheetVariant } from "./types";

const DEFAULT_VARIANT: SheetVariant = "solid";

const DEFAULT_SIDE: SheetSide = "right";

const DEFAULT_SIZE: SheetSize = "md";

// Popup del Sheet: surface (solid/outline/glass) + lado de anclaje con su slide + size en el eje transversal.
// Panel flotante: separado 1rem (--spacing-md) del borde y con rounded-lg (como Dialog), en vez de pegado a la
// pantalla — evita el borde "raro" de outline/glass contra el edge. El translate de entrada/salida incluye el
// margen (calc(100% + md)) para salir por completo fuera de pantalla.
// size setea --sheet-size y cada side lo consume en el eje correcto (ancho en left/right, alto en top/bottom):
// matriz lineal, agregar un size = una entrada; agregar un side = una entrada. Layout flex-col para que
// Header/Footer queden fijos y solo el Body scrollee.
export const sheetContentVariants = cva("absolute flex flex-col overflow-hidden rounded-lg shadow-xl transition-transform duration-(--duration-base) ease-emphasized motion-reduce:transition-none", {
	variants: {
		variant: {
			solid: "bg-base text-foreground",
			soft: "bg-base text-foreground",
			outline: "bg-base text-foreground border-2 border-divider",
			glass: "bg-base/70 text-foreground backdrop-blur-md border border-divider/60",
		},
		side: {
			right: "top-md bottom-md right-md w-(--sheet-size) max-w-[calc(100vw-2*var(--spacing-md))] data-starting-style:translate-x-[calc(100%+var(--spacing-md))] data-ending-style:translate-x-[calc(100%+var(--spacing-md))]",
			left: "top-md bottom-md left-md w-(--sheet-size) max-w-[calc(100vw-2*var(--spacing-md))] data-starting-style:-translate-x-[calc(100%+var(--spacing-md))] data-ending-style:-translate-x-[calc(100%+var(--spacing-md))]",
			top: "left-md right-md top-md h-(--sheet-size) max-h-[calc(100dvh-2*var(--spacing-md))] data-starting-style:-translate-y-[calc(100%+var(--spacing-md))] data-ending-style:-translate-y-[calc(100%+var(--spacing-md))]",
			bottom: "left-md right-md bottom-md h-(--sheet-size) max-h-[calc(100dvh-2*var(--spacing-md))] data-starting-style:translate-y-[calc(100%+var(--spacing-md))] data-ending-style:translate-y-[calc(100%+var(--spacing-md))]",
		},
		size: {
			xs: "[--sheet-size:var(--container-modal-xs)]",
			sm: "[--sheet-size:var(--container-modal-sm)]",
			md: "[--sheet-size:var(--container-modal-md)]",
			lg: "[--sheet-size:var(--container-modal-lg)]",
			xl: "[--sheet-size:var(--container-modal-xl)]",
			full: "[--sheet-size:100%]",
		},
	},
	defaultVariants: { variant: DEFAULT_VARIANT, side: DEFAULT_SIDE, size: DEFAULT_SIZE },
});
