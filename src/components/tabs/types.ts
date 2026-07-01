import { ColorUI, SizeUI, VariantUI } from "@/types/ui";

export type TabsVariants = VariantUI | "underline";

export type TabsColor = ColorUI;

export type TabsSize = Exclude<SizeUI, "xs" | "xl">;

export type TabsAlign = "start" | "center" | "end";
