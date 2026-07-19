import { FormControl } from "@/modules/forms";
import { FieldColor, FieldMode } from "./types";

// D-05: ambos helpers solo leen `isDirty`/`isTouched`/`error` -- tipados sobre ese `Pick` (no el
// `FormControl` completo) para que acepten directamente el selector `useShallow` de 5 keys que
// `Fieldset` arma en vez del control completo devuelto por `useStore` sin selector.
export function resolveShowError(mode: FieldMode, state: Pick<FormControl, "isDirty" | "isTouched">) {
	if (mode === "never") return false;
	if (mode === "always") return true;
	if (mode === "on-dirty") return state.isDirty;
	if (mode === "on-touched") return state.isTouched;
	return state.isDirty || state.isTouched; // "on-any"
}

export function resolveColor(color: FieldColor, showError: boolean, state: Pick<FormControl, "error">) {
	if (Boolean(state.error) && showError) return "danger";
	return color;
}

/**
 * Determina si un `FormControl.value` cuenta como "con valor" para flotar el label -- a diferencia
 * de un `Boolean(value)` ingenuo, maneja arrays (length), `Date` (siempre true), y objetos planos
 * recursivamente (el caso `{from:null,to:null}` de un `DateRangePicker` vacío debe resolver a
 * "sin valor" -- `Object.keys().length` solo no alcanza porque el shape vacío igual tiene 2 keys).
 */
export function hasFieldValue(value: unknown): boolean {
	if (value === null || value === undefined || value === "") return false;
	if (Array.isArray(value)) return value.length > 0;
	if (value instanceof Date) return true;
	if (typeof value === "object") {
		return Object.values(value as Record<string, unknown>).some((v) => hasFieldValue(v));
	}
	return true; // 0, false (checkbox), strings/numbers no vacíos
}
