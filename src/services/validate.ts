import { NODE_ENV } from "@/constants/environments";
import { Logger } from "@/services/logger";
import { z } from "zod";
import { Exception } from "./exception";

const logger = new Logger("server/services/validate");

/**
 * Validates a request body against a Zod schema
 * @param schema The Zod schema to validate against
 * @param data The data to validate
 * @returns A tuple containing the exception (if any) and the validated data
 */
export async function validate<T extends z.ZodTypeAny, B = unknown>(schema: T, data: B): Promise<[Exception | null, z.infer<T>]> {
	try {
		/* if (data instanceof FormData) data = fromFormData(data) as B; */

		const validated = await schema.safeParseAsync(data);

		if (validated.error) {
			// First-wins (CONTEXT D-46): zod emite issues en schema order; el primer issue por path es el mas actionable (required antes que min_length).
			const fields: Record<string, string> = {};
			for (const issue of validated.error.issues) {
				const key = issue.path.map(String).join(".");
				if (!(key in fields)) fields[key] = issue.message;
			}
			const error = new Exception("INVALID_REQUEST_BODY", 400, { fields });
			if (NODE_ENV === "development") logger.warn(validate.name, error.details?.fields);

			return [error, null as unknown as z.infer<T>];
		}

		return [null, validated.data];
	} catch (error) {
		const exception = new Exception("INVALID_REQUEST_BODY", 400, { error: String(error) });
		if (NODE_ENV === "development") logger.warn(validate.name, error);
		return [exception, null as unknown as z.infer<T>];
	}
}
