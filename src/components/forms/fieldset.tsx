import { cn } from "@/helpers/cn";
import React from "react";
import { FieldVariant } from "./types";
import { fieldsetVariants } from "./variants";

export type FieldsetProps = React.ComponentProps<"fieldset"> & {
	variant?: FieldVariant;
};

export function Fieldset({ className, variant, children, ...props }: FieldsetProps) {
	return (
		<fieldset className={cn(fieldsetVariants({ variant }), className)} {...props}>
			{children}
		</fieldset>
	);
}
