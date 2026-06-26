"use client";
import { Dialog } from "@base-ui/react/dialog";
import * as React from "react";

// Dialog.Root passthrough — controlado o incontrolado.
export function DialogRoot(props: React.ComponentProps<typeof Dialog.Root>) {
	return <Dialog.Root {...props} />;
}
