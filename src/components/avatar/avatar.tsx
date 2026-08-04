import { cn } from "@/helpers/cn";
import { Avatar as AvatarBase } from "@base-ui/react/avatar";
import { User } from "lucide-react";
import { AVATAR_ICON_SIZES, DEFAULT_SIZE, DEFAULT_VARIANT, getInitials } from "./helpers";
import { AvatarColor, AvatarSize, AvatarStatus, AvatarVariant } from "./types";
import { avatarFallbackStyle, avatarVariants } from "./variants";

export type AvatarProps = Omit<React.ComponentProps<"span">, "children"> & {
	variant?: AvatarVariant;

	color?: AvatarColor;

	size?: AvatarSize;

	status?: AvatarStatus;

	/** Texto sr-only que describe el `status` para lectores de pantalla -- el consumidor resuelve la clave i18n. */
	statusLabel?: string;

	src?: string;

	alt: string;

	name?: string;
};

export function Avatar({ variant = DEFAULT_VARIANT, size = DEFAULT_SIZE, color, status, statusLabel, className, src, alt, name, ref, ...props }: AvatarProps) {
	const initials = (name && getInitials(name)) || (alt && getInitials(alt)) || null;

	return (
		<AvatarBase.Root ref={ref} data-has-status={!!status} className={cn(color && `color-${color}`, avatarVariants({ size, variant, status }), className)} {...props}>
			<AvatarBase.Image src={src} alt={alt} className="size-full object-cover" />
			<AvatarBase.Fallback aria-hidden className={cn(avatarFallbackStyle({ size, variant }))}>
				{initials ?? <User className={AVATAR_ICON_SIZES[size]} />}
			</AvatarBase.Fallback>
			{status && statusLabel && <span className="sr-only">{statusLabel}</span>}
		</AvatarBase.Root>
	);
}
