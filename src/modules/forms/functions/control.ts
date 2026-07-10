import { Logger } from "@/services/logger"
import { AbstractInternal, AbstractStore } from "../types/abstract"
import { AsyncValidatorFn, DebounceFn, FnOptions, ParseFn, ValidateState, ValidatorError, ValidatorFn } from "../types/common"
import { FormControl } from "../types/control"
import { ControlSchema } from "../types/schema"
import { equals } from "./equals"

const logger = new Logger("forms/functions/control")

const logger = new Logger("forms/functions/control")

type Mutable<T> = { -readonly [P in keyof T]: T[P] }

type ControlApi<T = any> = {
	get: () => FormControl<T>
	set: {
		(state: FormControl<T> & AbstractInternal): void
		(state: Partial<FormControl<T> & AbstractInternal>): void
		(state: (state: FormControl<T> & AbstractInternal) => FormControl<T> & AbstractInternal): void
		(state: (state: Partial<FormControl<T> & AbstractInternal>) => FormControl<T> & AbstractInternal): void
	}
	debounce?: DebounceFn
}

type ValidateOptions<Fn extends ValidatorFn | AsyncValidatorFn> = {
	value: any
	validators: Fn[]
	parent: AbstractStore<any> | null
}

export function getErrors(options: ValidateOptions<ValidatorFn>): ValidateState {
	const { value, validators, parent } = options

	let error: ValidatorError = null
	for (const validator of validators) {
		const result = validator(value, parent)
		if (result) {
			error = result
			break
		}
	}

	return {
		error,
		status: error ? "invalid" : "valid",
	}
}

export async function getAsyncErrors(options: ValidateOptions<AsyncValidatorFn>): Promise<ValidateState> {
	const { value, validators, parent } = options
	try {
		let error: ValidatorError = null
		for await (const validator of validators) {
			error = await validator(value, parent)
			if (error) break
		}

		return {
			error,
			status: error ? "invalid" : "valid",
		}
	} catch (error) {
		logger.error("async validation threw", error)
		return {
			error: { key: "forms.async_error" },
			status: "invalid",
		}
	}
}

export function setValue<T>({ get, set, debounce }: ControlApi<T>) {
	return (value: T, options: FnOptions = {}) => {
		const { value: oldValue, isDisabled, isReadonly, parent, validators, asyncValidators, parse, isDirty } = get()
		const { captureChange = true, force = false, evaluateValidators = true } = options

		if ((isDisabled || isReadonly) && !force) return
		if (equals(oldValue as any, value as any) && !force) return

		value = parse ? parse(value) : value

		let update: Mutable<Partial<FormControl<T> & AbstractInternal>> = { value }
		if (captureChange) update.captureChange = captureChange
		if (!isDirty) update.isDirty = true

		if (!evaluateValidators) return set(update)

		let { error, status } = getErrors({ value, validators, parent })

		const isAsyncValidating = !error && asyncValidators.length > 0
		if (isAsyncValidating) status = "validating"

		set({ error, status, ...update })

		if (isAsyncValidating) {
			const applyResult = (result: ValidateState) => {
				if (!equals(get().value as any, value as any)) return
				set(result)
			}

			if (debounce) {
				debounce(() => getAsyncErrors({ value, validators: asyncValidators, parent }).then(applyResult))
				return
			}
			getAsyncErrors({ value, validators: asyncValidators, parent }).then(applyResult)
		}
	}
}

export function reset<T>({ get, set, debounce }: ControlApi<T>) {
	return (newSchema?: ControlSchema<T>) => {
		const { parent } = get()
		const schema = newSchema || get().schema

		let { value, isDisabled, isReadonly, validators = [], asyncValidators = [], parse = null } = schema

		value = parse ? parse(value) : value

		let update: Mutable<Partial<FormControl<T> & AbstractInternal>> = { value, isDisabled, isReadonly, validators, asyncValidators, parse }

		let { error, status } = getErrors({ value, validators, parent })
		if (!error && asyncValidators.length > 0) status = "validating"

		set({ error, status, ...update })

		if (status === "validating") {
			const applyResult = (result: ValidateState) => {
				if (!equals(get().value as any, value as any)) return
				set(result)
			}

			if (debounce) {
				debounce(() => getAsyncErrors({ value, validators: asyncValidators, parent }).then(applyResult))
				return
			}
			getAsyncErrors({ value, validators: asyncValidators, parent }).then(applyResult)
		}
	}
}

export function validate<T>({ get, set }: ControlApi<T>) {
	return () => {
		const { parent, value, validators } = get()

		const { error, status } = getErrors({ value, validators, parent })
		set({ error, status })
		return { error, status }
	}
}

export function asyncValidate<T>({ get, set, debounce }: ControlApi<T>) {
	return () => {
		return new Promise<ValidateState>(async (resolve) => {
			const { parent, value, error: oldError, status: oldStatus, asyncValidators } = get()
			if (asyncValidators.length === 0) return resolve({ error: oldError, status: oldStatus })

			if (debounce) {
				debounce(async () => {
					const { error, status } = await getAsyncErrors({ value, validators: asyncValidators, parent })
					if (equals(get().value as any, value as any)) set({ error, status })
					resolve({ error, status })
				})
				return
			}
			const { error, status } = await getAsyncErrors({ value, validators: asyncValidators, parent })
			if (equals(get().value as any, value as any)) set({ error, status })
			resolve({ error, status })
		})
	}
}

export function addValidators<T>({ get, set }: ControlApi<T>) {
	return (validators: ValidatorFn<T>[], { evaluateValidators = true }: FnOptions = {}) => {
		const { validators: currentValidators, validate } = get()
		const newValidators = validators.filter((v) => !currentValidators.includes(v))

		set({ validators: [...currentValidators, ...newValidators] })
		if (evaluateValidators) validate()
	}
}

export function addAsyncValidators<T>({ get, set }: ControlApi<T>) {
	return (validators: AsyncValidatorFn<T>[], { evaluateValidators = true }: FnOptions = {}) => {
		const { asyncValidators: currentAsyncValidators, asyncValidate } = get()
		const newAsyncValidators = validators.filter((v) => !currentAsyncValidators.includes(v))

		set({ asyncValidators: [...currentAsyncValidators, ...newAsyncValidators] })
		if (evaluateValidators) asyncValidate()
	}
}

export function removeValidators<T>({ get, set }: ControlApi<T>) {
	return (validator: ValidatorFn<T>, { evaluateValidators = true }: FnOptions = {}) => {
		const { validators: currentValidators, validate } = get()

		const newValidators = currentValidators.filter((v) => v !== validator)

		set({ validators: newValidators })
		if (evaluateValidators) validate()
	}
}

export function removeAsyncValidators<T>({ get, set }: ControlApi<T>) {
	return (validator: AsyncValidatorFn<T>, { evaluateValidators = true }: FnOptions = {}) => {
		const { asyncValidators: currentAsyncValidators, asyncValidate } = get()

		const newAsyncValidators = currentAsyncValidators.filter((v) => v !== validator)

		set({ asyncValidators: newAsyncValidators })
		if (evaluateValidators) asyncValidate()
	}
}

export function clearValidators<T>({ get, set }: ControlApi<T>) {
	return ({ evaluateValidators = true }: FnOptions = {}) => {
		const { validate } = get()
		set({ validators: [] })
		if (evaluateValidators) validate()
	}
}

export function clearAsyncValidators<T>({ get, set }: ControlApi<T>) {
	return ({ evaluateValidators = true }: FnOptions = {}) => {
		const { asyncValidate } = get()
		set({ asyncValidators: [] })
		if (evaluateValidators) asyncValidate()
	}
}

export function setError<T>({ set }: ControlApi<T>) {
	return (error: ValidatorError | null, { captureChange = true }: FnOptions = {}) => {
		set({ error, status: error ? "invalid" : "valid", captureChange })
	}
}

export function markAsDirty<T>({ set }: ControlApi<T>) {
	return () => set({ isDirty: true })
}

export function markAsPristine<T>({ set }: ControlApi<T>) {
	return () => set({ isDirty: false })
}

export function markAsTouched<T>({ set }: ControlApi<T>) {
	return () => set({ isTouched: true })
}

export function markAsUntouched<T>({ set }: ControlApi<T>) {
	return () => set({ isTouched: false })
}

export function enable<T>({ set }: ControlApi<T>) {
	return () => set({ isDisabled: false })
}

export function disable<T>({ set }: ControlApi<T>) {
	return () => set({ isDisabled: true })
}

export function readonly<T>({ set }: ControlApi<T>) {
	return () => set({ isReadonly: true })
}

export function readwrite<T>({ set }: ControlApi<T>) {
	return () => set({ isReadonly: false })
}

export function indeterminate<T>({ set }: ControlApi<T>) {
	return () => set({ isIndeterminate: true })
}

export function undeterminate<T>({ set }: ControlApi<T>) {
	return () => set({ isIndeterminate: false })
}

export function setParse<T>({ set }: ControlApi<T>) {
	return (parse: ParseFn) => set({ parse })
}
