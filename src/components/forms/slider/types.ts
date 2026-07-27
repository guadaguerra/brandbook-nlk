import { FieldColor, FieldSize } from "../types";

/** Mismo eje que el resto de los form fields -- solo brand + default (D-09). */
export type SliderColor = FieldColor;

/** `sm | md | lg` (D-09) -- Slider no adopta la escala xs..xl de los primitives no-field. */
export type SliderSize = FieldSize;

/** Valor nativo de `@base-ui/react/slider`: un thumb (`number`) o rango (`number[]`, típicamente 2). */
export type SliderValue = number | number[];
