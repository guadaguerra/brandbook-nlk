import { ZodType } from "zod"
import { StoreApi } from "zustand"
import { AbstractStore } from "../types/abstract"
import { DebounceMapFn, ValidatorError, ValidatorStatus } from "../types/common"
import { FormObjectState } from "../types/object"
import { materializeField } from "./materialize"
import { getRootError } from "./root-error"

/**
 * Shape real (heterogénea) del error de cada control agregado por `getObjectState` -- refleja los
 * 3 posibles kinds resueltos por `AbstractStore<any>` (`ControlStore`/`FormArrayStore`/`FormObjectStore`).
 * Ver nota equivalente en `functions/array.ts`.
 */
type ObjectControlError = ValidatorError | Record<string, ValidatorError | undefined> | ValidatorError[]

export function getObjectControl(path: string, fieldSchema: ZodType<any> | AbstractStore<any>, parent: StoreApi<any>, debounce?: DebounceMapFn, initialValue?: unknown): AbstractStore<any> {
	if ("getState" in fieldSchema) {
		const control = fieldSchema as StoreApi<any>
		const current = control.getState()
		if (current.parent && current.parent !== parent) {
			console.warn("[forms] reusing a control-store already attached to a different parent -- name/parent will be overwritten; create a new control instead of reusing store references across objects/arrays")
		}
		control.setState({ name: path, parent })
		return control
	}

	// Dispatch por kind (D-36): z.object -> createObject anidado, z.array -> createArray anidado, resto
	// -> createControl escalar. `initialValue` (del `.default()` del object padre, jerarquía D-35) siembra;
	// sin él cada hijo cae a su propio `.default()`. Ver materializeField para el keying de debounce.
	return materializeField(path, fieldSchema as ZodType<any>, parent, debounce, initialValue)
}

export function getObjectState(
	controls: Record<string, AbstractStore<any>>,
	rootSchema?: ZodType<any>,
): Pick<FormObjectState, "value" | "error" | "rootError" | "status" | "isValid" | "isInvalid" | "isPending" | "isAllTouched" | "isDirty"> {
	const defaultState: { value: Record<string, any>; error: Record<string, ObjectControlError>; status: ValidatorStatus[]; touched: boolean[]; dirty: boolean[] } = {
		value: {},
		error: {},
		status: [],
		touched: [],
		dirty: [],
	}

	const states = Object.values(controls)
		.map((c) => c.getState())
		.reduce((acc, state) => {
			acc.value[state.name] = state.value
			acc.error[state.name] = state.error
			acc.status.push(state.status)
			acc.touched.push("isTouched" in state ? state.isTouched : state.isAllTouched)
			acc.dirty.push(state.isDirty)
			return acc
		}, defaultState)

	// Validación de nivel raíz del objeto (`.refine`/`.superRefine` cross-field) sobre el valor
	// agregado, plegada en el verdicto: un objeto con todos sus campos válidos pero que falla el
	// refine cross-field (ej. password !== confirm) queda inválido en vivo, no solo al submit.
	const rootError = getRootError(rootSchema, states.value)
	const childrenValid = states.status.every((status: ValidatorStatus) => status === "valid")
	const childrenInvalid = states.status.some((status: ValidatorStatus) => status === "invalid")
	const isPending = states.status.some((status: ValidatorStatus) => status === "validating")
	const isInvalid = childrenInvalid || rootError !== null
	const isValid = childrenValid && rootError === null
	const status = isInvalid ? "invalid" : isPending ? "validating" : "valid"
	const isAllTouched = states.touched.every((touched: boolean) => touched)
	const isDirty = states.dirty.some((dirty: boolean) => dirty)

	return {
		value: states.value,
		error: states.error as FormObjectState["error"],
		rootError,
		status,
		isValid,
		isInvalid,
		isPending,
		isAllTouched,
		isDirty,
	}
}
