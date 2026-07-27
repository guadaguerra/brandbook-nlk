"use client";
import { Dialog } from "@base-ui/react/dialog";
import * as React from "react";

// Base UI solo expone Dialog.Close dentro del namespace del módulo (no hay un named export
// DialogClose en "@base-ui/react/dialog") — este wrapper lo re-expone con nombre propio,
// mismo molde que DialogTrigger, para que el AUDIT §5.1 quede completo.
export function DialogClose(props: React.ComponentProps<typeof Dialog.Close>) {
	return <Dialog.Close {...props} />;
}
