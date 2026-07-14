import { ZodType } from "zod"
import { StoreApi } from "zustand"
import { AbstractStore } from "../types/abstract"
import { FormArrayState } from "../types/array"
import { DebounceMapFn, ValidatorError, ValidatorStatus } from "../types/common"
import { materializeField } from "./materialize"
import { getRootError } from "./root-error"

/**
 * Shape real (heterogénea) del error de cada control agregado por `getArrayState` -- refleja los
 * 3 posibles kinds resueltos por `AbstractStore<any>` (`ControlStore`/`FormArrayStore`/`FormObjectStore`).
 * `AbstractError<T>`/`AbstractState<T>` (`types/abstract.ts`) no se usan acá porque su distribución
 * sobre `T = any` colapsa a una unión que no matchea el shape real de `FormObjectState.error`
 * (propiedades opcionales -> valores `| undefined`).
 */
type ArrayControlError = ValidatorError | Record<string, ValidatorError | undefined> | ValidatorError[]

export function getArrayControl(index: number, elementSchema: ZodType<any>, value: any, parent: StoreApi<any>, debounce?: DebounceMapFn): AbstractStore<any> {
	// Dispatch por kind (D-36): un array de objects/arrays materializa items anidados. `value` siembra
	// el item (jerarquía D-35). El debounce se keyea por índice (o `${index}.${sub}` para items anidados).
	return materializeField(index, elementSchema, parent, debounce, value)
}

export function getArrayState(
	controls: Array<AbstractStore<any>>,
	rootSchema?: ZodType<any>,
): Pick<FormArrayState, "value" | "error" | "rootError" | "status" | "isValid" | "isInvalid" | "isPending" | "isAllTouched" | "isDirty" | "length" | "isEmpty"> {
	const defaultState: { value: any[]; error: ArrayControlError[]; status: ValidatorStatus[]; touched: boolean[]; dirty: boolean[] } = {
		value: [],
		error: [],
		status: [],
		touched: [],
		dirty: [],
	}

	const states = controls
		.map((c) => c.getState())
		.reduce((acc, state) => {
			acc.value.push(state.value)
			acc.error.push(state.error)
			acc.status.push(state.status)
			acc.touched.push("isTouched" in state ? state.isTouched : state.isAllTouched)
			acc.dirty.push(state.isDirty)
			return acc
		}, defaultState)

	// Validación de nivel raíz (array `.min/.max/.length/.refine`) sobre el valor agregado, plegada
	// en el verdicto: un array vacío con `.min(1)` queda inválido aunque todos los hijos lo estén.
	const rootError = getRootError(rootSchema, states.value)
	const childrenValid = states.status.every((status: ValidatorStatus) => status === "valid")
	const childrenInvalid = states.status.some((status: ValidatorStatus) => status === "invalid")
	const isPending = states.status.some((status: ValidatorStatus) => status === "validating")
	const isInvalid = childrenInvalid || rootError !== null
	const isValid = childrenValid && rootError === null
	const status = isInvalid ? "invalid" : isPending ? "validating" : "valid"
	const isAllTouched = states.touched.every((touched: boolean) => touched)
	const isDirty = states.dirty.some((dirty: boolean) => dirty)

	return { value: states.value, error: states.error as FormArrayState["error"], rootError, status, isValid, isInvalid, isPending, isAllTouched, isDirty, length: controls.length, isEmpty: controls.length === 0 }
}
