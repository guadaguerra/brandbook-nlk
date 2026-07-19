import type { ControlStore } from "@/modules/forms";
import type { ZodType } from "zod";
import type { FieldsetProps } from "../fieldset";

export type DateRangePickerProps = {
	name?: string;
	control?: ControlStore;
	schema?: ZodType<{ from: Date | null; to: Date | null }>;
	minDate?: Date;
	maxDate?: Date;
} & Omit<FieldsetProps, "name" | "control" | "children" | "labelId" | "active" | "endContent">;
