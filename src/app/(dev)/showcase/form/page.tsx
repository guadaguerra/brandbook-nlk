import { ArrayMethodsSection } from "./components/array-methods-section";
import { ControlSection } from "./components/control-section";
import { ExperienceSection } from "./components/experience-section";
import { FieldsetSection } from "./components/fieldset-section";
import { FormsSection } from "./components/forms-section";
import { ProfileSection } from "./components/profile-section";

export default async function ShowcaseFormPage() {
	return (
		<main className="max-w-7xl mx-auto px-xl py-3xl">
			<div className="mb-3xl">
				<h1 className="text-display font-semibold text-foreground mb-sm">Forms Showcase</h1>
				<p className="text-body text-muted-foreground">
					Dev-only route — one section per `src/modules/forms` capability (standalone control, object form, nested object+array, array-of-objects, full array-method
					matrix). Not linked in production navigation.
				</p>
			</div>

			{/* ── Standalone control ───────────────────────────────────────────── */}
			<ControlSection />

			{/* ── Fieldset (visual field wrapper — variant/color/size/label/tips) ── */}
			<FieldsetSection />

			{/* ── Object form (async debounce + business-error bridge) ────────── */}
			<FormsSection />

			{/* ── Nested object + array, edit mode via .default() ─────────────── */}
			<ProfileSection />

			{/* ── Array of objects, 3-level nesting, move/swap ─────────────────── */}
			<ExperienceSection />

			{/* ── Full 12-method FormArray matrix ──────────────────────────────── */}
			<ArrayMethodsSection />
		</main>
	);
}
