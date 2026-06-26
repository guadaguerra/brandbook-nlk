"use client";
import { Dialog } from "@base-ui/react/dialog";
import * as React from "react";

export function DialogPortal(props: React.ComponentProps<typeof Dialog.Portal>) {
	return <Dialog.Portal {...props} />;
}
