import { Tooltip as BaseTooltip } from "@base-ui/react/tooltip";
import * as React from "react";

export type TooltipProviderProps = React.ComponentProps<typeof BaseTooltip.Provider>;

export function TooltipProvider({ ...props }: TooltipProviderProps) {
	return <BaseTooltip.Provider {...props} />;
}
