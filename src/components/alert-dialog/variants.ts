import { cn } from "@/helpers/cn";
import { cva } from "class-variance-authority";
import { AlertDialogSize, AlertDialogVariant } from "./types";

const DEFAULT_VARIANT: AlertDialogVariant = "solid";

const DEFAULT_SIZE: AlertDialogSize = "md";

// Popup del AlertDialog: mismo molde que dialogPopupVariants (D-21, radius/sombra grande
// rounded-lg + shadow-xl) — centrado fijo + surface (solid/soft/outline/glass) + tope de ancho
// por size, compartiendo los tokens --container-modal-* con Dialog/Sheet (D-12).
export const alertDialogPopupVariants = cva(
	cn(
		// Centrado inmune al containing-block del portal (translate y scale son props independientes en TW v4: no colisionan)
		"fixed left-1/2 top-1/2 z-50 -translate-x-1/2 -translate-y-1/2",
		// Ancho fluido con margen garantizado, capeado por size; alto máximo con scroll delegado al consumidor
		"flex max-h-[calc(100dvh-2*var(--spacing-lg))] w-[calc(100vw-2*var(--spacing-lg))] flex-col overflow-hidden",
		"rounded-lg shadow-xl outline-none",
		// Animación enter/exit
		"transition-[opacity,scale] duration-(--duration-base) ease-emphasized",
		"data-starting-style:opacity-0 data-starting-style:scale-95",
		"data-ending-style:opacity-0 data-ending-style:scale-95",
		// Degradado reduced-motion
		"motion-reduce:transition-none motion-reduce:data-starting-style:scale-100 motion-reduce:data-ending-style:scale-100",
	),
	{
		variants: {
			variant: {
				solid: "bg-base text-foreground",
				soft: "bg-base text-foreground",
				outline: "bg-base text-foreground border-2 border-divider",
				glass: "bg-base/70 text-foreground backdrop-blur-xl border border-divider/60",
			},
			// Named utilities desde --container-modal-* (globals.scss): los keys xs/sm/md/lg/xl
			// contra --spacing colisionan (max-w-xs = 0.5rem), por eso el namespace propio.
			// full sin tope: el width base (viewport - 2·lg) ya deja margen para el backdrop.
			size: {
				xs: "max-w-modal-xs",
				sm: "max-w-modal-sm",
				md: "max-w-modal-md",
				lg: "max-w-modal-lg",
				xl: "max-w-modal-xl",
				full: "max-w-none",
			},
		},
		defaultVariants: { variant: DEFAULT_VARIANT, size: DEFAULT_SIZE },
	},
);
