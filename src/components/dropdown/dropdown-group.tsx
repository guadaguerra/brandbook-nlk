"use client";
import { cn } from "@/helpers/cn";
import { Menu } from "@base-ui/react/menu";

export type DropdownGroupProps = React.ComponentProps<typeof Menu.Group> & {
	label?: React.ReactNode;

	labelProps?: React.ComponentProps<typeof Menu.GroupLabel>;
};

export function DropdownGroup({ className, children, label, labelProps = {}, ...props }: DropdownGroupProps) {
	return (
		<Menu.Group className={cn(className)} {...props}>
			{label && (
				<Menu.GroupLabel {...labelProps} className={cn("px-md py-xs text-label font-medium text-muted-foreground", labelProps.className)}>
					{label}
				</Menu.GroupLabel>
			)}
			{children}
		</Menu.Group>
	);
}
