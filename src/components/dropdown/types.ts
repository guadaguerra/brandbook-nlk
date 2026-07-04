import { ColorUI } from "@/types/ui";

// Dropdown restringe el eje surface a solid/outline/glass (sin "soft"), coherente con Dialog/Sheet/Popover.
export type DropdownVariant = "solid" | "outline" | "glass";

// El color lo define cada item (re-apunta --ui-bg/fg/divider vía la clase color-{name}).
export type DropdownColor = ColorUI;
