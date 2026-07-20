import { ControlStore } from "@/modules/forms";
import { ComponentProps, createContext, ReactNode } from "react";
import { ZodType } from "zod";
import { FieldColor, FieldSize } from "../types";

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
	/** No-op default para el caso huérfano (T-13-20) -- un `Radio` renderizado fuera de cualquier `RadioGroup`. */
	markAsTouched: () => void;
};

/**
 * Comparte `color`/`size`/`markAsTouched` de `RadioGroup` a cada `Radio` item hijo, así un caller no
 * repite `color`/`size` por item (D-01: un solo control por group, los items son dumb value
 * carriers). Default inerte (`neutral`/`md`/no-op) si un `Radio` se monta fuera de cualquier
 * `RadioGroup`.
 */
export const RadioGroupContext = createContext<RadioGroupContextValue>({
	color: "neutral",
	size: "md",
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
} & Omit<ComponentProps<"div">, "children" | "defaultValue">;
