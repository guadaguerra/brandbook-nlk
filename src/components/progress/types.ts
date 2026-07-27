import { ColorUI, SizeUI } from "@/types/ui";

// Progress es una barra, no un contenedor con superficie — sin eje `variant` (excepción deliberada,
// junto a Card/Link, documentada en AGENTS.md §UI Primitives).
export type ProgressColor = ColorUI;

// SizeUI cerrado en 5 (D-28): controla la altura de la barra.
export type ProgressSize = SizeUI;
