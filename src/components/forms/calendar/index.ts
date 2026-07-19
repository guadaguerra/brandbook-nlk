// Barrel INTERNO de este folder -- deliberadamente NO re-exportado desde
// src/components/forms/index.ts (Calendar es internal-only, consumido via "../calendar" por
// DatePicker/DateRangePicker en planes posteriores de esta fase).
export { Calendar } from "./calendar";
export type { CalendarProps, CalendarRangeProps, CalendarSingleProps } from "./types";
