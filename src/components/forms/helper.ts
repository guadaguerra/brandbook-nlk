import { FormControl } from "@/modules/forms";
import { FieldColor, FieldMode } from "./types";

export function resolveShowError(mode: FieldMode, state: FormControl) {
	if (mode === "never") return false;
	if (mode === "always") return true;
	if (mode === "on-dirty") return state.isDirty;
	if (mode === "on-touched") return state.isTouched;
	return state.isDirty || state.isTouched; // "on-any"
}

export function resolveColor(color: FieldColor, showError: boolean, state: FormControl) {
	if (Boolean(state.error) && showError) return "danger";
	return color;
}
