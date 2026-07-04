import { ColorUI, SizeUI, VariantUI } from "@/types/ui";

export type ButtonColor = ColorUI;

// `text` es un variant propio del Button (ghost/text button), igual que Badge extiende con `dot`.
export type ButtonVariant = VariantUI | "text";

export type ButtonSize = SizeUI;
