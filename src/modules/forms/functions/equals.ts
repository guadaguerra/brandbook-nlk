type EqualTypes = string | number | boolean | null | undefined | Date | object | Array<EqualTypes>

export function equals<T extends EqualTypes>(a: T, b: T): boolean {
	if (Array.isArray(a)) {
		if (!Array.isArray(b)) return false
		if (a.length !== b.length) return false

		return a.every((v, i) => equals(v, b[i]))
	}

	if (a instanceof Date) {
		if (!(b instanceof Date)) return false
		return a.getTime() === b.getTime()
	}

	if (typeof a === "object") {
		if (typeof b !== "object") return false
		if (!a && !b) return true
		if (!a || !b) return false
		if (Object.keys(a).length !== Object.keys(b).length) return false

		return Object.keys(a).every((k) => equals((a as any)[k], (b as any)[k]))
	}

	return a === b
}
