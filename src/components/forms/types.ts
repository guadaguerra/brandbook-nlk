import { ColorUI, SizeUI, VariantUI } from "@/types/ui";

export type FieldVariant = VariantUI;

export type FieldColor = ColorUI;

export type FieldSize = Exclude<SizeUI, "xs" | "xl">;

export type FieldLabelPosition = "outside" | "inside";
