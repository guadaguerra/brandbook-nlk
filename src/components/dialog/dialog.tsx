"use client";
import { Dialog as BaseDialog } from "@base-ui/react/dialog";
import * as React from "react";

// Dialog root — passthrough de Base UI (controlado o incontrolado). Provee focus-trap,
// scroll-lock, cierre por ESC/backdrop y restauración de foco al conjunto de compound parts.
export function Dialog(props: React.ComponentProps<typeof BaseDialog.Root>) {
	return <BaseDialog.Root {...props} />;
}
