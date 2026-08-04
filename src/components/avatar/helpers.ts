import { cx } from "class-variance-authority";
import { SizeUI, VariantUI } from "@/types/ui";

export type AvatarVariant = VariantUI;

export const DEFAULT_VARIANT: AvatarVariant = "solid";

export type AvatarSize = SizeUI;

export const DEFAULT_SIZE: AvatarSize = "md";

/** Tamaño del ícono `User` de fallback, proporcional al tamaño del avatar (~50% del contenedor). */
export const AVATAR_ICON_SIZES: Record<AvatarSize, string> = {
	xs: "size-3",
	sm: "size-4",
	md: "size-5",
	lg: "size-6",
	xl: "size-8",
};

export const AVATAR_STATUSES = {
	inactive: cx("ring-2 ring-foreground/50 ring-offset-1 ring-offset-background"),

	pending: "ring-2 ring-warning ring-offset-1 ring-offset-background",
	processing: "ring-2 ring-warning ring-offset-1 ring-offset-background",

	paused: "ring-2 ring-info ring-offset-1 ring-offset-background",

	confirmed: "ring-2 ring-success ring-offset-1 ring-offset-background",
	active: "ring-2 ring-success ring-offset-1 ring-offset-background",

	error: "ring-2 ring-danger ring-offset-1 ring-offset-background",
	blocked: "ring-2 ring-danger ring-offset-1 ring-offset-background",
	rejected: "ring-2 ring-danger ring-offset-1 ring-offset-background",
	expired: "ring-2 ring-danger ring-offset-1 ring-offset-background",
};
export type AvatarStatus = keyof typeof AVATAR_STATUSES;

export function getInitials(name: string): string {
	return name
		.trim()
		.split(/\s+/)
		.slice(0, 2)
		.map((part) => part[0]?.toUpperCase() ?? "")
		.join("");
}
