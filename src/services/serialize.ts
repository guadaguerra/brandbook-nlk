/**
 * Detecta objetos que no son plain objects y deben convertirse a primitivos.
 * Ej: ObjectId, Date, Buffer, Decimal128, etc.
 */
function isPlainObject(value: object): boolean {
	const proto = Object.getPrototypeOf(value);
	return proto === Object.prototype || proto === null;
}

type SerializedOptions = {
	omitedKeys?: string[];
};

export type Serialized<T> = T extends null ? null : T extends undefined ? undefined : T extends Array<infer U> ? Serialized<U>[] : T extends object ? Omit<T, "_id" | "__v"> : T;

export const serialize = <T extends object>(data: T, options: SerializedOptions = {}): Serialized<T> => {
	const { omitedKeys = ["_id", "__v", "password"] } = options;

	if (data === null) return null as unknown as Serialized<T>;
	if (data === undefined) return undefined as unknown as Serialized<T>;
	if (typeof data === "string") return data;
	if (typeof data === "number") return data;
	if (typeof data === "boolean") return data;
	if (typeof data === "bigint") return data;
	if (data instanceof Date) return data.toISOString() as unknown as Serialized<T>;

	if (Array.isArray(data)) {
		return data.map((item) => serialize(item, options)) as Serialized<T>;
	}

	if (!isPlainObject(data) && "toString" in data && typeof data.toString === "function") {
		return data.toString() as unknown as Serialized<T>;
	}

	const newData: Record<string, unknown> = {};
	for (const key in data) {
		if (omitedKeys.includes(key)) continue;

		const item = data[key];
		if (typeof item === "object" && item !== null) {
			newData[key] = serialize(item, options);
			continue;
		}

		newData[key] = item;
	}

	return newData as Serialized<T>;
};
