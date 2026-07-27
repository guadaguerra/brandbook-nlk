import { cn } from "@/helpers/cn";
import { PolymorphicProps } from "@/types/global";
import { X } from "lucide-react";
import * as React from "react";
import { ChipColor, ChipSize, ChipVariant } from "./types";
import { chipVariants } from "./variants";

export type ChipProps<E extends React.ElementType = "span"> = PolymorphicProps<
	E,
	{
		color?: ChipColor;

		size?: ChipSize;

		variant?: ChipVariant;

		/**
		 * Fuerza el modo interactivo (focus ring + cursor pointer). Se infiere `true` automáticamente si
		 * `as` no es "span" o si `onClick` está presente. SOLO afecta estilos: no agrega rol, `tabIndex`
		 * ni handlers de teclado -- un chip clickeable DEBE renderizarse sobre un elemento nativamente
		 * interactivo (`as="button"`); un `<span onClick>` no es enfocable ni activable con Enter/Space.
		 */
		interactive?: boolean;

		/** Muestra un botón de remove (X) con hit-area ≥44px sin agrandar el ícono visual (D-11). */
		removable?: boolean;

		onClose?: () => void;

		/** Label i18n del botón de remove -- Chip no tiene acceso directo a `useTranslations`, el consumidor lo resuelve. */
		closeLabel?: string;
	}
>;

export function Chip<E extends React.ElementType = "span">({
	as,
	className,
	variant,
	size,
	color,
	interactive,
	removable,
	onClose,
	closeLabel,
	ref,
	children,
	...props
}: ChipProps<E>) {
	const Element = as || "span";
	const isInteractive = interactive ?? ((Boolean(as) && as !== "span") || Boolean(props.onClick));

	return (
		<Element ref={ref} data-interactive={isInteractive || undefined} className={cn(chipVariants({ variant, size }), color && `color-${color}`, className)} {...props}>
			{variant === "dot" && <span aria-hidden className="size-1.5 rounded-full bg-(--ui-bg)" />}
			{children}
			{removable && (
				<button
					type="button"
					aria-label={closeLabel}
					onClick={onClose}
					className="relative inline-flex items-center justify-center rounded-full hover:bg-(--ui-bg)/20 after:absolute after:-inset-4 after:content-['']"
				>
					<X className="size-3" aria-hidden />
				</button>
			)}
		</Element>
	);
}
