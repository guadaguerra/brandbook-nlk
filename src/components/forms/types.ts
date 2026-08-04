import { ColorUI, SizeUI, VariantUI } from "@/types/ui";
import { FieldErrorProps } from "./field-error";

export type FieldVariant = VariantUI | "underline";

/**
 * Solo brand + default. Los colores de feedback (`success`/`warning`/`danger`/`info`) NO son
 * seleccionables via prop -- `Fieldset` deriva `danger` del estado del control vinculado
 * (ver `fieldset.tsx`), nunca se elige a mano.
 */
export type FieldColor = Exclude<ColorUI, "success" | "warning" | "danger" | "info">;

export type FieldSize = Exclude<SizeUI, "xs" | "xl">;

export type FieldLabelPosition = "outside" | "inside";

/** Mismo union que `FieldError` (`@/modules/forms`) -- gatea la visibilidad del error Y de `errorTip`. */
export type FieldMode = FieldErrorProps["mode"];

/** Mismo contrato que `FieldError.errorTip` -- `Fieldset` lo reenvía sin bifurcar. */
export type FieldErrorTip = FieldErrorProps["errorTip"];
