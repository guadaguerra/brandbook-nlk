import { FieldErrorProps } from "@/modules/forms";
import { ColorUI, SizeUI, VariantUI } from "@/types/ui";

export type FieldVariant = VariantUI;

/**
 * Solo brand + neutral. Los colores de feedback (`success`/`warning`/`danger`/`info`) NO son
 * seleccionables via prop -- `Fieldset` deriva `danger` del estado del control vinculado
 * (ver `fieldset.tsx`), nunca se elige a mano.
 */
export type FieldColor = Exclude<ColorUI, "success" | "warning" | "danger" | "info">;

export type FieldSize = Exclude<SizeUI, "xs" | "xl">;

export type FieldLabelPosition = "outside" | "inside";

/** Mismo union que `FieldError` (`@/modules/forms`) -- gatea la visibilidad del error Y de `errorTip`. */
export type FieldMode = FieldErrorProps["mode"];
