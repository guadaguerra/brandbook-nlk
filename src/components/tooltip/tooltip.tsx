"use client";
import { cn } from "@/helpers/cn";
import { Tooltip as BaseTooltip } from "@base-ui/react/tooltip";
import * as React from "react";
import { TooltipAnimation, TooltipColor, TooltipVariant } from "./types";
import { tooltipArrowVariants, tooltipVariants } from "./variants";

export type TooltipTriggerProps = React.ComponentProps<typeof BaseTooltip.Trigger>;

export type TooltipPopupProps = React.ComponentProps<typeof BaseTooltip.Popup>;

export type TooltipArrowProps = React.ComponentProps<typeof BaseTooltip.Arrow>;

export type TooltipPositionerProps = React.ComponentProps<typeof BaseTooltip.Positioner>;

export type TooltipSlots = {
	trigger?: TooltipTriggerProps;

	popup?: TooltipPopupProps;

	arrow?: TooltipArrowProps;

	positioner?: TooltipPositionerProps;
};

export type TooltipProps = React.ComponentProps<typeof BaseTooltip.Root> & {
	variant?: TooltipVariant;

	color?: TooltipColor;

	animate?: TooltipAnimation;

	side?: TooltipPositionerProps["side"];

	sideOffset?: number;

	align?: TooltipPositionerProps["align"];

	alignOffset?: number;

	showArrow?: boolean;

	arrowPadding?: number;

	delay?: number;

	closeDelay?: number;

	content: React.ReactNode;

	slots?: TooltipSlots;

	children: React.ReactNode;
};

export function Tooltip({
	variant,
	color = "default",
	side,
	align,
	sideOffset,
	alignOffset,
	arrowPadding = 10,
	showArrow = false,
	animate = "scale",
	delay = 100,
	closeDelay = 300,
	content,
	children,
	slots,
	onOpenChange,
	...props
}: TooltipProps) {
	const triggerRef = React.useRef<HTMLButtonElement>(null);
	const [scopedTheme, setScopedTheme] = React.useState<string | null>(null);
	const { trigger = {}, popup = {}, arrow = {}, positioner = {} } = slots || {};

	sideOffset = sideOffset ? sideOffset : showArrow ? 6 : 4;

	// The popup is portaled to <body>, so it escapes any nested [data-theme] subtree the trigger lives in.
	// On open, mirror the trigger's nearest explicit theme onto the portaled popup so its colors match the
	// trigger's context. No explicit ancestor (i.e. `system`) → leave unset and let the root/@media resolve it.
	const handleOpenChange: typeof onOpenChange = (open, details) => {
		if (onOpenChange) onOpenChange(open, details);

		if (open) {
			const triggerTheme = triggerRef.current?.closest("[data-theme]")?.getAttribute("data-theme") ?? null;
			setScopedTheme(triggerTheme);
		}
	};

	// Merge the trigger onto the child element when possible (avoids nesting <button> inside <button>);
	// fall back to wrapping plain text/fragments in Base UI's own trigger button.
	// NOTE: we intentionally avoid React.isValidElement(children) here — under the React Compiler it
	// misfires for some memoized element children (returns false for a genuine element), which made the
	// trigger fall back to its own <button> and nest the child's button. A typeof check is reliable:
	// anything that isn't a string/number/array is the single element we render-merge into the trigger.
	const isElementChild = typeof children === "object" && children !== null && !Array.isArray(children);
	const triggerChild = isElementChild ? { render: children as React.ReactElement } : { children };

	return (
		<BaseTooltip.Root onOpenChange={handleOpenChange} {...props}>
			<BaseTooltip.Trigger ref={triggerRef} delay={delay} closeDelay={closeDelay} {...trigger} {...triggerChild} />
			<BaseTooltip.Portal>
				<BaseTooltip.Positioner
					{...positioner}
					data-theme={scopedTheme ?? undefined}
					className={cn("z-50", color && `color-${color}`, positioner?.className)}
					side={side ?? positioner?.side}
					align={align ?? positioner?.align}
					arrowPadding={arrowPadding ?? positioner?.arrowPadding}
					sideOffset={sideOffset ?? positioner?.sideOffset}
					alignOffset={alignOffset ?? positioner?.alignOffset}
				>
					{showArrow && <BaseTooltip.Arrow {...arrow} className={cn(tooltipArrowVariants({ variant, animate }), arrow?.className)} />}
					<BaseTooltip.Popup {...popup} className={cn(tooltipVariants({ variant, animate }), popup?.className)}>
						{content}
					</BaseTooltip.Popup>
				</BaseTooltip.Positioner>
			</BaseTooltip.Portal>
		</BaseTooltip.Root>
	);
}
