"use client";
import { createContext, use } from "react";
import { SheetSide } from "./types";

// side vive en el root Sheet (define el swipeDirection del Drawer) y baja por contexto al Content,
// que lo consume para posicionar el popup. Así swipe y anclaje visual quedan siempre en sync.
export const SheetSideContext = createContext<SheetSide>("right");

export const useSheetSide = () => use(SheetSideContext);
