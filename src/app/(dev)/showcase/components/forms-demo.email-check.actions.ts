"use server";
import { Exception } from "@/services/exception";
import { Logger } from "@/services/logger";
import { safe } from "@/services/safe";
import { validate } from "@/services/validate";
import { CheckEmailAvailableBody } from "./forms-demo.email-check.validator";

const logger = new Logger("showcase/forms-demo-email-check");

/**
 * Chequeo fake de disponibilidad de email, consumido por el `.refine(async)` de `DemoFormBody`
 * (D-28/D-29). Vive aislado en su propio archivo -- sin importar nada de `forms-demo.validator.ts` --
 * para romper el ciclo de import validator<->actions. Simula latencia de red real (400ms) para
 * que el debounce declarado en `.meta({ debounce: 400 })` sea visible en la demo sin necesitar DB.
 */
export const checkEmailAvailable = safe(async (body: CheckEmailAvailableBody) => {
	try {
		const [error, data] = await validate(CheckEmailAvailableBody, body);
		if (error) throw error;

		await new Promise((resolve) => setTimeout(resolve, 400));

		return { taken: data.email === "taken@example.com" };
	} catch (error) {
		if (Exception.isException(error)) throw error;
		logger.error("unexpected error in check email available", error);
		throw new Exception();
	}
});
