"use client";
import { Menu } from "@base-ui/react/menu";
import * as React from "react";

export function Dropdown(props: React.ComponentProps<typeof Menu.Root>) {
	return <Menu.Root {...props} />;
}
