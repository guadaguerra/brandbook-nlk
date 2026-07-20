import type { ControlStore } from "@/modules/forms";
import type { ZodType } from "zod";
import type { FieldsetProps } from "../fieldset";

export type DatePickerProps = {
	name?: string;
	control?: ControlStore;
	schema?: ZodType<Date | null>;
	minDate?: Date;
	maxDate?: Date;
	/**
	 * Elige el patrón de máscara (`helpers.ts`'s `deriveDateMaskPattern`/`deriveDateTimeMaskPattern`/
	 * `deriveTimeMaskPattern`, Vía B G-08). `"time"` omite el trigger de calendario (sin picker de
	 * grilla para un campo solo-hora); `"datetime"` preserva la hora ya tipeada al elegir un día del
	 * calendario. Default `"date"`.
	 */
	type?: "date" | "datetime" | "time";
} & Omit<FieldsetProps, "name" | "control" | "children" | "labelId" | "active" | "endContent">;
