import { cva } from "class-variance-authority";

// Bare/transparent -- el box (border/bg/padding/radio/focus-ring) ya lo aporta el `Fieldset` que
// envuelve el `DateRangePicker` (mismo tratamiento que `dateInputVariants` en
// `date-picker/variants.ts`). Duplicación deliberada per D-16 -- ambas cva son visualmente
// idénticas hoy, pero cada componente owns su propia variants.ts.
export const rangeInputVariants = cva("w-full bg-transparent text-body focus-visible:outline-none");
