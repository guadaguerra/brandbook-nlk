"use client";
import { cn } from "@/helpers/cn";
import { Menu } from "@base-ui/react/menu";

export function DropdownItem({ className, ...props }: React.ComponentProps<typeof Menu.Item>) {
	return (
		<Menu.Item
			className={cn(
				"relative flex cursor-default select-none items-center",
				"px-md py-xs text-label rounded-md",
				"outline-none transition-colors duration-(--duration-fast)",
				// Estado highlight usa el color del --ui-bg axis (accent = primary por default)
				"data-[highlighted]:bg-(--ui-bg)/10 data-[highlighted]:text-(--ui-bg)",
				"data-[disabled]:pointer-events-none data-[disabled]:opacity-50",
				"motion-reduce:transition-none",
				className,
			)}
			{...props}
		/>
	);
}
