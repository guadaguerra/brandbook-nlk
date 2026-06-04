// Public surface — getUploadService + registerUploadDriver. El mock se
// autoregistra eagerly al cargar el barrel para que `getUploadService()`
// funcione sin wiring en dev (CONTEXT D-17). Consumers que quieran un
// driver real (S3, Vercel Blob, UploadThing) registran desde su
// `instrumentation.ts`.
import { registerUploadDriver } from "./server/factory";
import { mockUploadService } from "./server/adapters/mock";
import { MOCK_DRIVER } from "./constants/drivers";

registerUploadDriver(MOCK_DRIVER, () => mockUploadService);

export { getUploadService, registerUploadDriver } from "./server/factory";
export { MOCK_DRIVER } from "./constants/drivers";
export type { UploadService, PutInput } from "./types/service";
