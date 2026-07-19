import type { SupportedLocale } from "@/modules/intl";

export type CalendarSingleProps = {
	mode?: "single";
	value: Date | null;
	onChange: (date: Date) => void;
};

export type CalendarRangeProps = {
	mode: "range";
	value: { from: Date | null; to: Date | null };
	onChange: (range: { from: Date | null; to: Date | null }) => void;
};

export type CalendarProps = (CalendarSingleProps | CalendarRangeProps) & {
	/** Default: `useTypedLocale()`. */
	locale?: SupportedLocale;
	minDate?: Date;
	maxDate?: Date;
	/** Mes inicialmente mostrado. Default: `value` (single) / `value.from` (range) / hoy. */
	defaultMonth?: Date;
};
