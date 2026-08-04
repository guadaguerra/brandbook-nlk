// AlertDialog expone las 4 variants canónicas (D-03), igual que Dialog — "soft" es una 4ta
// superficie neutra (mismo bg-base que solid); el panel NUNCA se tiñe por color, el color
// vive en el backdrop (ver AlertDialogContentProps.color).
export type AlertDialogVariant = "solid" | "soft" | "outline" | "glass";

export type AlertDialogSize = "xs" | "sm" | "md" | "lg" | "xl" | "full";
