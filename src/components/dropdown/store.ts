"use client";
import { createContext, use } from "react";
import { DropdownVariant } from "./types";

// variant se puede fijar en Dropdown (root) y baja por contexto a DropdownContent, que puede overridearlo
// con su propia prop. Así el consumidor lo establece en cualquiera de los dos lugares.
export const DropdownVariantContext = createContext<DropdownVariant | undefined>(undefined);

export const useDropdownVariant = () => use(DropdownVariantContext);
