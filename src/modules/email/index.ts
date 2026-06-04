// Public surface — getEmailService + registerEmailDriver. El mock se
// autoregistra eagerly al cargar el barrel para que `getEmailService()`
// funcione sin wiring en dev (CONTEXT D-17). Consumers que quieran un
// driver real registran desde su `instrumentation.ts`.
import { registerEmailDriver } from "./server/factory";
import { mockEmailService } from "./server/adapters/mock";
import { MOCK_DRIVER } from "./constants/drivers";

registerEmailDriver(MOCK_DRIVER, () => mockEmailService);

export { getEmailService, registerEmailDriver } from "./server/factory";
export { MOCK_DRIVER } from "./constants/drivers";
export type { EmailService } from "./types/service";
export type { EmailTemplate } from "./types/template";
