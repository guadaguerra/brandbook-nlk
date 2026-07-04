import { Skeleton } from "@/components/skeleton";
import { Section, ThemePair } from "./common";

export type SkeletonSectionProps = {};

export function SkeletonSection({}: SkeletonSectionProps) {
	return (
		<Section title="Skeleton — shimmer (motion-reduce: no animation)">
			<ThemePair>
				<div className="flex flex-col gap-sm">
					<Skeleton className="h-4 w-3/4" />
					<Skeleton className="h-4 w-1/2" />
					<Skeleton className="h-4 w-5/6" />
					<div className="flex gap-sm mt-sm">
						<Skeleton className="size-10 rounded-full" />
						<div className="flex flex-col gap-xs flex-1">
							<Skeleton className="h-3 w-1/3" />
							<Skeleton className="h-3 w-2/3" />
						</div>
					</div>
				</div>
			</ThemePair>
		</Section>
	);
}
