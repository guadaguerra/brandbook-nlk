import { cn } from "@/helpers/cn";
import { getInitials } from "./helpers";
import { AvatarColor, AvatarSize, AvatarVariant } from "./types";
import { avatarVariants } from "./variants";

export type AvatarProps = Omit<React.ComponentProps<"span">, "children"> & {
	variant?: AvatarVariant;

	color?: AvatarColor;

	size?: AvatarSize;

	src?: string;

	alt: string;

	name?: string;
};

export function Avatar({ size, color, variant, className, src, alt, name, ref, ...props }: AvatarProps) {
	const initials = name ? getInitials(name) : alt ? getInitials(alt) : "?";

	return (
		<span ref={ref} className={cn(avatarVariants({ size, variant }), color && `color-${color}`, className)} {...props}>
			{src ? (
				// eslint-disable-next-line @next/next/no-img-element
				<img src={src} alt={alt} className="size-full object-cover" />
			) : (
				<span aria-hidden="true" className="select-none">
					{initials}
				</span>
			)}
			{/* Accessible label for initials fallback */}
			{!src && <span className="sr-only">{alt}</span>}
		</span>
	);
}
