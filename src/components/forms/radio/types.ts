import { ControlStore } from "@/modules/forms";
import { ComponentProps, createContext, ReactNode } from "react";
import { ZodType } from "zod";
import { FieldColor, FieldSize, FieldVariant } from "../types";

/** Radio no tiene precedente `underline` (mismo recorte que `Checkbox`, `CheckboxVariant`). */
export type RadioVariant = Exclude<FieldVariant, "underline">;

export type RadioOption = {
	value: string;
	label: ReactNode;
	disabled?: boolean;
};

/**
 * Firma del render-prop `children` cuando `RadioGroup` recibe `items` (G-04) -- mismo contrato que
 * `SelectItemRenderFn`/`ComboboxItemRenderFn`: espeja `Array.prototype.map` (`item`/`index`/`array`).
 */
export type RadioItemRenderFn<T> = (item: T, index: number, array: T[]) => ReactNode;

/**
 * Props del item individual (`Radio`) -- `color`/`size`/`markAsTouched` vienen del
 * `RadioGroupContext` de su `RadioGroup` padre, nunca como prop propia (un caller no las repite
 * por item).
 */
export type RadioItemProps = {
	value: string;
	disabled?: boolean;
	children: ReactNode;
};

export type RadioGroupContextValue = {
	color: FieldColor;
	size: FieldSize;
	variant: RadioVariant;
	/** No-op default para el caso huérfano (T-13-20) -- un `Radio` renderizado fuera de cualquier `RadioGroup`. */
	markAsTouched: () => void;
};

/**
 * Comparte `color`/`size`/`variant`/`markAsTouched` de `RadioGroup` a cada `Radio` item hijo, así un
 * caller no repite `color`/`size`/`variant` por item (D-01: un solo control por group, los items son
 * dumb value carriers). Default inerte (`default`/`md`/`glass`/no-op) si un `Radio` se monta fuera de
 * cualquier `RadioGroup`.
 */
export const RadioGroupContext = createContext<RadioGroupContextValue>({
	color: "default",
	size: "md",
	variant: "glass",
	markAsTouched: () => {},
});

export type RadioGroupProps<T = RadioOption> = {
	name?: string;
	control?: ControlStore;
	schema?: ZodType<string>;
	/** Data fuente para los items -- combinada con `children` funcion (render-prop) o auto-renderizada via `Radio` cuando `children` se omite (G-04). */
	items?: T[];
	/** `ReactNode` estatico (el caller escribe sus propios `<Radio>`) o render-prop `(item, index, array) => ReactNode` invocado por cada `items` entry. */
	children?: ReactNode | RadioItemRenderFn<T>;
	orientation?: "horizontal" | "vertical";
	color?: FieldColor;
	size?: FieldSize;
	variant?: RadioVariant;

	/**
	 * Nombre accesible del grupo -- se renderiza como `<span id={labelId}>` y se vincula via
	 * `aria-labelledby` en el `BaseRadioGroup` (D-23). Sin `label`, el grupo queda sin nombre
	 * accesible salvo que el caller provea el suyo propio (`aria-label`/`aria-labelledby` externos).
	 */
	label?: ReactNode;

	/** Override manual de "requerido" -- gana sobre la derivación automática desde `schema` (D-24). */
	required?: boolean;
} & Omit<ComponentProps<"div">, "children" | "defaultValue">;
