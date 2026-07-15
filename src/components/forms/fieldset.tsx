import { cn } from "@/helpers/cn";
import { ControlStore, ValidatorError } from "@/modules/forms";
import React from "react";
import { FieldColor, FieldLabelPosition, FieldSize, FieldVariant } from "./types";
import { fieldsetVariants } from "./variants";

export type FieldsetProps = React.ComponentProps<"fieldset"> & {
	variant?: FieldVariant;

	size?: FieldSize;

	color?: FieldColor;

	labelPosition?: FieldLabelPosition;

	label?: React.ReactNode;

	/**
	 * `Fieldset` no expone prop `name` ni se suscribe al contexto de forms (`useControlContext`),
	 * por lo que no puede resolver un `ControlStore` real. La rama función queda inerte hasta que
	 * un consumidor externo la invoque él mismo — hoy solo se renderiza la rama `ReactNode`.
	 */
	infoTip?: React.ReactNode | ((control: ControlStore) => React.ReactNode);

	/** Misma limitación que `infoTip` — ver arriba. */
	errorTip?: React.ReactNode | ((control: ValidatorError) => React.ReactNode);

	startContent?: React.ReactNode;

	endContent?: React.ReactNode;
};

export function Fieldset({
	className,
	variant,
	size,
	color = "neutral",
	labelPosition = "outside",
	label,
	infoTip,
	errorTip,
	startContent,
	endContent,
	ref,
	children,
	...props
}: FieldsetProps) {
	const infoContent = typeof infoTip === "function" ? null : infoTip;
	const errorContent = typeof errorTip === "function" ? null : errorTip;

	return (
		<fieldset ref={ref} className={cn("flex flex-col gap-2xs border-0 p-0 disabled:pointer-events-none disabled:opacity-60", className)} {...props}>
			{/* Nombre accesible real del grupo — única fuente para AT. <legend> solo puede ser hijo
			    directo de <fieldset>, y "inside" pide el label DENTRO del box con su propio border/bg,
			    así que el label VISIBLE se duplica más abajo (afuera o adentro del box), marcado aria-hidden. */}
			{label && <legend className="sr-only">{label}</legend>}

			{labelPosition === "outside" && label && (
				<span aria-hidden className="px-2xs text-label text-foreground/70">
					{label}
				</span>
			)}

			<div className={cn(fieldsetVariants({ variant, size }), color && `color-${color}`)}>
				{labelPosition === "inside" && label && (
					<span aria-hidden className="block text-label text-(--ui-bg)">
						{label}
					</span>
				)}

				<div className="flex items-center gap-sm">
					{startContent && <span className="shrink-0 text-(--ui-bg)">{startContent}</span>}
					<div className="min-w-0 flex-1">{children}</div>
					{endContent && <span className="shrink-0 text-(--ui-bg)">{endContent}</span>}
				</div>

				{infoContent && <p className="text-label text-foreground/60">{infoContent}</p>}
			</div>

			{errorContent && (
				<p role="alert" className="text-label text-danger">
					{errorContent}
				</p>
			)}
		</fieldset>
	);
}
