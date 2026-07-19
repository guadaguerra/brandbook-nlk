import { ArrayMethodsSection } from "./components/array-methods-section";
import { ComboboxSection } from "./components/combobox-section";
import { ControlSection } from "./components/control-section";
import { DatePickerSection } from "./components/date-picker-section";
import { DateRangePickerSection } from "./components/date-range-picker-section";
import { ExperienceSection } from "./components/experience-section";
import { FormsSection } from "./components/forms-section";
import { ProfileSection } from "./components/profile-section";
import { SelectSection } from "./components/select-section";
import { TogglesSection } from "./components/toggles-section";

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

			{/* ── Object form (async debounce + business-error bridge) ────────── */}
			<FormsSection />

			{/* ── Select (Fieldset-head + Base UI select, single + multi) ─────── */}
			<SelectSection />

			{/* ── Combobox (Fieldset-head + Base UI combobox, filterable + chips) */}
			<ComboboxSection />

			{/* ── DatePicker (Fieldset-head, typeable input + Popover calendar) ── */}
			<DatePickerSection />

			{/* ── DateRangePicker (Fieldset-head, two inputs + shared range calendar) ── */}
			<DateRangePickerSection />

			{/* ── Nested object + array, edit mode via .default() ─────────────── */}
			<ProfileSection />

			{/* ── Array of objects, 3-level nesting, move/swap ─────────────────── */}
			<ExperienceSection />

			{/* ── Full 12-method FormArray matrix ──────────────────────────────── */}
			<ArrayMethodsSection />

			<TogglesSection />
		</main>
	);
}
