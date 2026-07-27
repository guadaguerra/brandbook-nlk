"use client";
import { cn } from "@/helpers/cn";
import { Toggle as BaseToggle } from "@base-ui/react/toggle";
import { useToggleGroupStore } from "./toggle-group";
import { ToggleColor } from "./types";
import { toggleItemVariants } from "./variants";

export type ToggleProps = React.ComponentProps<typeof BaseToggle> & {
	/** Override del color heredado del ToggleGroup — opcional, sólo para casos con un item destacado (D-14). */
	color?: ToggleColor;
};

// Item dentro de un <ToggleGroup> (o standalone). Consume variant/size del contexto del grupo;
// el color puede heredarse o sobreescribirse por-item. Estado data-pressed estilizado en
// toggleItemVariants — ver ToggleDataAttributes.d.ts.
export function Toggle({ className, color, ...props }: ToggleProps) {
	const { variant, color: groupColor, size } = useToggleGroupStore();
	const resolvedColor = color ?? groupColor;

	return <BaseToggle className={cn(toggleItemVariants({ variant, size }), resolvedColor && `color-${resolvedColor}`, className)} {...props} />;
}
