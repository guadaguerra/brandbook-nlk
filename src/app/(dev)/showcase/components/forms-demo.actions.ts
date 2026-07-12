"use server";
import { Exception } from "@/services/exception";
import { Logger } from "@/services/logger";
import { safe } from "@/services/safe";
import { validate } from "@/services/validate";
import { DemoFormBody } from "./forms-demo.validator";

const logger = new Logger("showcase/forms-demo-actions");

/**
 * Server action demo (FORM-02/FORM-03). Valida con `DemoFormBody` y dispara un error de
 * negocio `EMAIL_TAKEN` para el valor mágico `"taken@example.com"` -- sin `details.fields`
 * a propósito, para que `<Form>` lo enrute a `formError` (bridge de negocio, D-13) en vez
 * de a un campo puntual (eso es lo que demuestra el checkpoint humano, Task 3 paso 7).
 */
export const submitDemoForm = safe(async (body: DemoFormBody) => {
	try {
		const [error, data] = await validate(DemoFormBody, body);
		if (error) throw error;

		if (data.email === "taken@example.com") throw new Exception("EMAIL_TAKEN", 409, { message: "forms.demo.email_taken" });

		return { ok: true, name: data.name };
	} catch (error) {
		if (Exception.isException(error)) throw error;
		logger.error("unexpected error in demo form submit", error);
		throw new Exception();
	}
});
