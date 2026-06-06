import { clsx, type ClassValue } from "clsx";
import { extendTailwindMerge } from "tailwind-merge";

// El template define font-sizes semánticos en @theme (text-body/label/heading/display).
// tailwind-merge no los conoce: los matchea contra el grupo text-color y, cuando una
// utilidad de tamaño aparece después de una de color en el merge, descarta el color
// (por eso Button/Tooltip-solid perdían el color y Badge no — ahí el color iba último).
// Registrarlos como font-size los separa del grupo text-color: ambos sobreviven al merge.
const twMerge = extendTailwindMerge({
	extend: {
		classGroups: {
			"font-size": [{ text: ["body", "label", "heading", "display"] }],
		},
	},
});

export function cn(...inputs: ClassValue[]): string {
	return twMerge(clsx(inputs));
}
