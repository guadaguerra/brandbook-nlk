"use client";
import { cn } from "@/helpers/cn";
import { Menu } from "@base-ui/react/menu";

export function DropdownTrigger({ className, children, ...props }: React.ComponentProps<typeof Menu.Trigger>) {
	// Merge the trigger onto the child element when possible (avoids nesting <button> inside <button>);
	// fall back to wrapping plain text/fragments in Base UI's own trigger button.
	// NOTE: we intentionally avoid React.isValidElement(children) here — under the React Compiler it
	// misfires for some memoized element children (returns false for a genuine element), which made the
	// trigger fall back to its own <button> and nest the child's button. A typeof check is reliable:
	// anything that isn't a string/number/array is the single element we render-merge into the trigger.
	const isElementChild = typeof children === "object" && children !== null && !Array.isArray(children);
	const triggerChild = isElementChild ? { render: children as React.ReactElement } : { children };

	return <Menu.Trigger className={cn(className)} {...props} {...triggerChild} />;
}
