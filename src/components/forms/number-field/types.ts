import { FieldColor, FieldSize } from "../types";

/** Mismo eje que el resto de los form fields -- solo brand + default (D-09). */
export type NumberFieldColor = FieldColor;

/** `sm | md | lg` (D-09) -- NumberField no adopta la escala xs..xl de los primitives no-field. */
export type NumberFieldSize = FieldSize;
