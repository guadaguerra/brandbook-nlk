import { Skeleton } from "@/components/skeleton";
import { Example, Section } from "./common";

export type SkeletonSectionProps = {};

export function SkeletonSection({}: SkeletonSectionProps) {
	return (
		<Section title="Skeleton">
			<Example title="Shimmer" description="Placeholder con shimmer; bajo motion-reduce no anima.">
				<div className="flex flex-col gap-sm">
					<Skeleton className="h-4 w-3/4" />
					<Skeleton className="h-4 w-1/2" />
					<Skeleton className="h-4 w-5/6" />
					<div className="flex gap-sm mt-sm">
						<Skeleton preset="circle" className="size-10" />
						<div className="flex flex-col gap-xs flex-1">
							<Skeleton preset="text" />
							<Skeleton preset="text" className="w-2/3" />
						</div>
					</div>
				</div>
			</Example>
			<Example title="Presets" description='preset="text" | "circle" | "rect" (default) — formas listas sin repetir clases a mano.'>
				<div className="flex items-center gap-lg">
					<Skeleton preset="rect" className="h-16 w-24" />
					<Skeleton preset="circle" className="size-16" />
					<Skeleton preset="text" className="w-40" />
				</div>
			</Example>
			<Example title="count" description="count agrupa N copias apiladas (ej. líneas de texto) sin que el consumidor repita divs.">
				<Skeleton preset="text" count={3} className="w-full" />
			</Example>
		</Section>
	);
}
