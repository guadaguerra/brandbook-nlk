"use client";
import { cn } from "@/helpers/cn";
import { Radio as BaseRadio } from "@base-ui/react/radio";
import { ComponentProps, useContext } from "react";
import { RadioGroupContext, RadioItemProps } from "./types";
import { radioIndicatorDotVariants, radioRootVariants } from "./variants";

/**
 * `Radio` (item) -- mitad "item" del compound split `RadioGroup`+`Radio` (D-18, G-10). Lee
 * `color`/`size`/`markAsTouched` del `RadioGroupContext` que su `RadioGroup` padre provee, en vez de
 * recibirlos como props propias -- un caller nunca repite `color`/`size` por item. Nunca crea su
 * propio `useFormControl` (D-01, un solo control por group, dueño de `RadioGroup`).
 *
 * Huérfano (T-13-20): sin `RadioGroup` en el árbol, cae al default inerte del Context
 * (`neutral`/`md`/no-op) -- visualmente neutral, nunca crashea.
 */
export function Radio({ value, disabled, children, className, ...props }: RadioItemProps & Omit<ComponentProps<"label">, "children">) {
	const { color, size, markAsTouched } = useContext(RadioGroupContext);

	return (
		<label className={cn("inline-flex items-center gap-2xs", `color-${color}`, className)} {...props}>
			<BaseRadio.Root value={value} disabled={disabled} onBlur={() => markAsTouched()} className={cn(radioRootVariants({ size }))}>
				<BaseRadio.Indicator className={cn(radioIndicatorDotVariants({ size }))} />
			</BaseRadio.Root>
			<span className="text-label">{children}</span>
		</label>
	);
}
