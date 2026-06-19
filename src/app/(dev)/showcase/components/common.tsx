export function ThemePair({ children }: { children: React.ReactNode }) {
	return (
		<div className="grid grid-cols-2 gap-md">
			<div data-theme="light" className="rounded-lg border border-divider bg-base text-foreground p-lg">
				<p className="mb-md text-label font-medium text-muted-foreground">Light</p>
				{children}
			</div>
			<div data-theme="dark" className="rounded-lg border border-divider bg-base text-foreground p-lg">
				<p className="mb-md text-label font-medium text-muted-foreground">Dark</p>
				{children}
			</div>
		</div>
	);
}

function SectionTitle({ children }: { children: React.ReactNode }) {
	return <h2 className="text-heading font-semibold text-foreground mb-md">{children}</h2>;
}

export function Section({ title, children }: { title: string; children: React.ReactNode }) {
	return (
		<section className="mb-3xl">
			<SectionTitle>{title}</SectionTitle>
			{children}
		</section>
	);
}
