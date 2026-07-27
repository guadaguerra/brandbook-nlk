"use client";
import { Drawer } from "@base-ui/react/drawer";
import * as React from "react";

// Verificado contra node_modules/@base-ui/react/drawer/close/DrawerClose.d.ts (RESEARCH Open
// Question 1): Drawer.Close existe con la misma forma que Dialog.Close (botón nativo, mismo
// contrato NativeButtonProps + BaseUIComponentProps). Base UI solo lo expone dentro del
// namespace Drawer (no hay named export DrawerClose en "@base-ui/react/drawer") — este wrapper
// lo re-expone con nombre propio, mismo molde que SheetTrigger/DialogClose.
export function SheetClose(props: React.ComponentProps<typeof Drawer.Close>) {
	return <Drawer.Close {...props} />;
}
