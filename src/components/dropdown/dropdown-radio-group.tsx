"use client";
import { Menu } from "@base-ui/react/menu";
import * as React from "react";

// Sin superficie propia -- agrupa DropdownRadioItem (mismo rol que Menu.Group para radios).
export type DropdownRadioGroupProps = React.ComponentProps<typeof Menu.RadioGroup>;

export function DropdownRadioGroup(props: DropdownRadioGroupProps) {
	return <Menu.RadioGroup {...props} />;
}
