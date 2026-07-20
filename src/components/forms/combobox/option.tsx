"use client";
import { cn } from "@/helpers/cn";
import { Combobox as BaseCombobox } from "@base-ui/react/combobox";
import { Check } from "lucide-react";
import { ReactNode } from "react";
import { comboboxItemVariants } from "./variants";

export type ComboboxOptionProps = {
	value: string;
	disabled?: boolean;
	children: ReactNode;
};

/**
 * Item de popup del `Combobox` -- envuelve `BaseCombobox.Item` con un `BaseCombobox.ItemIndicator`
 * (check mark, solo monta cuando el item esta seleccionado, resuelto reactivamente por Base UI) para
 * mantener paridad visual con `SelectOption` (`select/option.tsx`, G-02). A diferencia de Select,
 * Combobox's item markup no usa un sub-part `ItemText` separado -- el label se renderiza directo como
 * `children` del `Item`. Exportado standalone para el caso `items`+render-prop y el caso `children`
 * estatico (G-04) -- `combobox.tsx` tambien lo usa internamente como renderer default cuando `items`
 * se pasa sin `children` funcion.
 */
export function ComboboxOption({ value, disabled, children }: ComboboxOptionProps) {
	return (
		<BaseCombobox.Item value={value} disabled={disabled} className={cn(comboboxItemVariants())}>
			{children}
			<BaseCombobox.ItemIndicator className="ml-auto shrink-0">
				<Check className="size-3.5" aria-hidden />
			</BaseCombobox.ItemIndicator>
		</BaseCombobox.Item>
	);
}
