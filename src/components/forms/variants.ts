import { cva, cx } from "class-variance-authority";
import { FieldSize, FieldVariant } from "./types";

const DEFAULT_VARIANT: FieldVariant = "solid";

const DEFAULT_SIZE: FieldSize = "md";

export const fieldsetVariants = cva(
	cx(
		"group relative flex flex-col transition-colors duration-(--duration-fast) ease-standard",
		"focus-within:ring-2 focus-within:ring-(--ui-divider) focus-within:ring-offset-2 focus-within:ring-offset-(--color-background)",
	),
	{
		variants: {
			// Cada variant declara su propio radio de esquina -- mismo patrón que `tabListVariants`
			// (`src/components/tabs/variants.ts`), nunca heredado del string base compartido.
			variant: {
				solid: "rounded-xl border border-(--ui-bg)/20 bg-(--ui-bg)/10",
				soft: "rounded-xl border border-transparent bg-(--ui-bg)/12",
				outline: "rounded-xl border-2 border-divider bg-transparent",
				glass: "rounded-xl border border-(--ui-bg)/20 bg-(--ui-bg)/10 shadow-sm backdrop-blur-md",
				// Geometría/motion alineadas a `tabTriggerVariants.underline` (borde inferior, sin
				// laterales/superior, fondo transparente) -- NUNCA el tinte `bg-surface`/`bg-base` de
				// `tabListVariants` (D-09 exige `--ui-bg`/`--ui-fg` para el color de las 4 variants
				// existentes; `underline` no tiñe fondo en absoluto). Radio: `rounded-t-sm` elegido
				// (mirror de `tabTriggerVariants.underline`) sobre "sin radio" -- el corte recto contra
				// el borde inferior recto se ve más pulido con una esquina superior mínima.
				underline: "rounded-t-sm border-0 border-b-2 border-(--ui-divider) bg-transparent group-focus-within:border-(--ui-bg)",
			},
			size: {
				sm: "gap-2xs px-sm py-xs",
				md: "gap-xs px-md py-sm",
				lg: "gap-sm px-lg py-md",
			},
		},
		defaultVariants: { variant: DEFAULT_VARIANT, size: DEFAULT_SIZE },
	},
);
