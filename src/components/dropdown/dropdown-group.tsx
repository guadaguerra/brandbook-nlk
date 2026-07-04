"use client";
import { cn } from "@/helpers/cn";
import { Menu } from "@base-ui/react/menu";

export type DropdownGroupProps = React.ComponentProps<typeof Menu.Group> & {
	label?: React.ReactNode;

	labelProps?: React.ComponentProps<typeof Menu.GroupLabel>;
};

export function DropdownGroup({ className, children, label, labelProps = {}, ...props }: DropdownGroupProps) {
	return (
		<Menu.Group className={cn("group/dropdown-group", className)} {...props}>
			{label && (
				<Menu.GroupLabel
					{...labelProps}
					className={cn(`bg-surface text-foreground px-md py-1.5 group/dropdown-not-first:mt-1.5 text-label font-medium rounded-md`, labelProps.className)}
				>
					{label}
				</Menu.GroupLabel>
			)}
			{children}
		</Menu.Group>
	);
}
