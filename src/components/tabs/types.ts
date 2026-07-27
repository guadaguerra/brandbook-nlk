import { ColorUI, SizeUI, VariantUI } from "@/types/ui";

export type TabsVariant = VariantUI | "underline";

export type TabsColor = ColorUI;

export type TabsSize = Exclude<SizeUI, "xs" | "xl">;

export type TabsAlign = "start" | "center" | "end";

/** Layout flow (Base UI): `horizontal` (lista en fila, indicador inferior) o `vertical` (lista en columna, indicador lateral). */
export type TabsOrientation = "horizontal" | "vertical";
