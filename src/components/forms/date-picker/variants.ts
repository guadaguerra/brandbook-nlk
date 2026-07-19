import { cva } from "class-variance-authority";

// Bare/transparent -- el box (border/bg/padding/radio/focus-ring) ya lo aporta el `Fieldset` que
// envuelve el `DatePicker` (mismo tratamiento que `textFieldVariants` en
// `src/components/forms/variants.ts`, mismo racional que `Select`/`Combobox`'s propio trigger/input
// cva). No hay una cva de popup-surface propia -- el calendario reusa `PopoverContent.variant`.
export const dateInputVariants = cva("w-full bg-transparent text-body focus-visible:outline-none");
