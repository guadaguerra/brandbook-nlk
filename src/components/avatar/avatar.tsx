import { cn } from "@/helpers/cn";
import { ColorUI, SizeUI, VariantUI } from "@/types/ui";
import { avatarVariants } from "./avatar.variants";
import { getInitials } from "./helpers";

// Avatar: hand-rolled img + initials fallback (D-21: Server Component, Open Q4).
// NOT Base UI Avatar — stays as a Server Component with zero client JS.
// D-20: ComponentProps extension, ref-as-prop, ...props spread, cn() merge.
// T-06-12: alt text required; surfaced in showcase. No "use client".

export type AvatarSize = SizeUI;

export type AvatarColor = ColorUI;

export type AvatarVariant = VariantUI;

export type AvatarProps = Omit<React.ComponentProps<"span">, "children"> & {
	size?: AvatarSize;

	color?: AvatarColor;

	variant?: AvatarVariant;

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
