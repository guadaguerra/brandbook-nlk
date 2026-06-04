import { cn } from "@/components/_lib/cn";

// Avatar: hand-rolled img + initials fallback (D-21: Server Component, Open Q4).
// NOT Base UI Avatar — stays as a Server Component with zero client JS.
// D-20: ComponentProps extension, ref-as-prop, ...props spread, cn() merge.
// T-06-12: alt text required; surfaced in showcase. No "use client".

export type AvatarSize = "sm" | "md" | "lg" | "xl";

const sizeClasses: Record<AvatarSize, string> = {
	sm: "size-8 text-[11px]",
	md: "size-10 text-[13px]",
	lg: "size-12 text-[15px]",
	xl: "size-16 text-[18px]",
};

export type AvatarProps = Omit<React.ComponentProps<"span">, "children"> & {
	src?: string;
	alt: string;
	name?: string;
	size?: AvatarSize;
};

// Derives initials from a name: "John Doe" → "JD", "Alice" → "A"
function getInitials(name: string): string {
	return name
		.trim()
		.split(/\s+/)
		.slice(0, 2)
		.map((part) => part[0]?.toUpperCase() ?? "")
		.join("");
}

export function Avatar({ className, src, alt, name, size = "md", ref, ...props }: AvatarProps) {
	const initials = name ? getInitials(name) : alt ? getInitials(alt) : "?";

	return (
		<span
			ref={ref}
			className={cn(
				"relative inline-flex shrink-0 items-center justify-center overflow-hidden rounded-[--radius-full] bg-[--color-muted] font-[--font-weight-medium] text-[--color-muted-foreground]",
				sizeClasses[size],
				className,
			)}
			{...props}
		>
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
