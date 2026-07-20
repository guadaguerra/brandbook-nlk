"use client";
import { cn } from "@/helpers/cn";
import { Select as BaseSelect } from "@base-ui/react/select";
import { Check } from "lucide-react";
import { ReactNode } from "react";
import { selectItemVariants } from "./variants";

export type SelectOptionProps = {
	value: string;
	disabled?: boolean;
	children: ReactNode;
};

/**
 * Item de popup del `Select` -- envuelve `BaseSelect.Item` con un `BaseSelect.ItemIndicator` (check
 * mark, solo monta cuando el item esta seleccionado, resuelto reactivamente por Base UI, sin
 * comparacion manual contra `controller.value`) para resolver G-02. Exportado standalone para el
 * caso `items`+render-prop y el caso `children` estatico (G-04) -- `select.tsx` tambien lo usa
 * internamente como renderer default cuando `items` se pasa sin `children` funcion.
 */
export function SelectOption({ value, disabled, children }: SelectOptionProps) {
	return (
		<BaseSelect.Item value={value} disabled={disabled} className={cn(selectItemVariants())}>
			<BaseSelect.ItemText>{children}</BaseSelect.ItemText>
			<BaseSelect.ItemIndicator className="ml-auto shrink-0">
				<Check className="size-3.5" aria-hidden />
			</BaseSelect.ItemIndicator>
		</BaseSelect.Item>
	);
}
