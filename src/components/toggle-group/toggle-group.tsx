"use client";
import { cn } from "@/helpers/cn";
import { ToggleGroup as BaseToggleGroup } from "@base-ui/react/toggle-group";
import { createContext, use } from "react";
import { ToggleColor, ToggleGroupVariant, ToggleSize } from "./types";
import { toggleGroupVariants } from "./variants";

export type ToggleGroupState = {
	variant?: ToggleGroupVariant;

	color?: ToggleColor;

	size?: ToggleSize;
};

// Context de axes — mismo molde que TabsStore/AccordionStore, inline acá porque el plan no lista
// un store.ts separado para ToggleGroup (D-14). Cada Toggle hijo consume variant/color/size.
const ToggleGroupStore = createContext<ToggleGroupState | null>(null);

// Sin Provider (Toggle standalone, soportado por Base UI) devuelve un estado inerte `{}` en vez de
// tirar -- los defaults visuales los resuelven los `defaultVariants` de `toggleItemVariants` (mismo
// patrón de default inerte que `RadioGroupContext`).
export const useToggleGroupStore = () => {
	return use(ToggleGroupStore) ?? {};
};

export type ToggleGroupProps = React.ComponentProps<typeof BaseToggleGroup> & {
	variant?: ToggleGroupVariant;

	color?: ToggleColor;

	size?: ToggleSize;
};

// Wrapper sobre @base-ui/react/toggle-group — roving tabindex y selección single/multiple
// (prop `multiple`, default false) los gestiona Base UI por completo; acá sólo la capa de estilo
// + el contexto que propaga variant/color/size a cada <Toggle> hijo.
export function ToggleGroup({ className, variant, color, size, orientation, ...props }: ToggleGroupProps) {
	return (
		<ToggleGroupStore.Provider value={{ variant, color, size }}>
			<BaseToggleGroup orientation={orientation} className={cn(toggleGroupVariants({ variant, size, orientation }), className)} {...props} />
		</ToggleGroupStore.Provider>
	);
}
