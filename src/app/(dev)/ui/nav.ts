// Single source of truth de la navegación del showcase. Server-safe (solo
// metadata, sin imports de client components) para que el Sidebar del layout
// lo consuma sin arrastrar los section components al bundle del chrome.
// El registry.tsx mapea cada slug a su(s) demo(s) + prop docs.

export type NavStatus = "stable" | "new";

export type NavItem = {
	/** Segmento de ruta bajo el base de su sección (ej. "button" → /ui/button). */
	slug: string;
	label: string;
	/** Descripción de una línea, mostrada en el Overview y como tooltip. */
	summary: string;
	status?: NavStatus;
};

export type NavGroup = {
	title: string;
	items: NavItem[];
};

export type NavSection = {
	id: string;
	title: string;
	/** Prefijo de ruta. Los items resuelven `${base}/${slug}`. */
	base: "/ui" | "/ui/form";
	/** Ruta del índice/overview de la sección. */
	overview: "/ui" | "/ui/form";
	groups: NavGroup[];
};

export const NAV: NavSection[] = [
	{
		id: "components",
		title: "Components",
		base: "/ui",
		overview: "/ui",
		groups: [
			{
				title: "Actions",
				items: [
					{ slug: "button", label: "Button", summary: "Acción primaria. 5 variantes × 7 colores × 5 tamaños, icon-only, loading, as-link." },
					{ slug: "link", label: "Link", summary: "Ancla tipada sobre next/link con los mismos ejes de color y tamaño." },
					{ slug: "chip", label: "Chip", summary: "Etiqueta compacta para estados, tags y badges. Reemplaza al badge de shadcn." },
					{ slug: "dropdown", label: "Dropdown", summary: "Menú de acciones anclado, con separadores, ítems destructivos y submenús." },
					{ slug: "context-menu", label: "ContextMenu", summary: "Menú activado con right-click (o long-press touch), reusa 1:1 el sistema visual de Dropdown.", status: "new" },
					{ slug: "kbd", label: "Kbd", summary: "Representación de teclas y atajos de teclado." },
					{ slug: "toggle-group", label: "ToggleGroup", summary: "Segmented control single/multiple sobre botones toggle, con roving tabindex.", status: "new" },
				],
			},
			{
				title: "Data display",
				items: [
					{ slug: "card", label: "Card", summary: "Superficie contenedora con Header / Content / Footer y variantes flat, soft, glass." },
					{ slug: "avatar", label: "Avatar", summary: "Imagen de usuario con fallback de iniciales, indicador de estado y tamaños." },
					{ slug: "table", label: "Table", summary: "Tabla de datos con header, filas y chips de estado embebidos." },
					{ slug: "breadcrumb", label: "Breadcrumb", summary: "Ruta de navegación jerárquica con separadores." },
					{ slug: "pagination", label: "Pagination", summary: "Control de paginación con elipsis, prev/next y estado activo." },
					{ slug: "tabs", label: "Tabs", summary: "Navegación por pestañas con indicador animado y paneles." },
					{ slug: "accordion", label: "Accordion", summary: "Paneles expandibles/colapsables con teclado y animación de altura.", status: "new" },
					{ slug: "separator", label: "Separator", summary: "Divisor accesible horizontal o vertical sobre el token divider.", status: "new" },
					{ slug: "scroll-area", label: "ScrollArea", summary: "Scrollbar sintético accesible, consistente entre Chrome/Firefox/Safari.", status: "new" },
				],
			},
			{
				title: "Feedback",
				items: [
					{ slug: "alert", label: "Alert", summary: "Mensaje contextual persistente con color semántico, título y descripción." },
					{ slug: "toast", label: "Toast", summary: "Notificación efímera. Módulo de infra sobre Base UI: stacked/list, 6 posiciones." },
					{ slug: "spinner", label: "Spinner", summary: "Indicador de carga indeterminado en varios tamaños y colores." },
					{ slug: "progress", label: "Progress", summary: "Barra de progreso determinate/indeterminate con ancho calculado por Base UI.", status: "new" },
					{ slug: "skeleton", label: "Skeleton", summary: "Placeholder de contenido asíncrono para evitar saltos de layout." },
					{ slug: "tooltip", label: "Tooltip", summary: "Etiqueta flotante on-hover / on-focus con posicionamiento inteligente." },
					{ slug: "empty-state", label: "Empty state", summary: "Estado vacío con icono, título, descripción y acción." },
				],
			},
			{
				title: "Overlays",
				items: [
					{ slug: "alert-dialog", label: "AlertDialog", summary: "Modal centrado no-descartable — confirmación explícita, sin click-outside ni ESC.", status: "new" },
					{ slug: "dialog", label: "Dialog", summary: "Modal centrado con backdrop, foco atrapado y tamaños de contenedor." },
					{ slug: "sheet", label: "Sheet", summary: "Panel deslizante anclado a un borde (drawer)." },
					{ slug: "popover", label: "Popover", summary: "Superficie flotante anclada a un trigger, para contenido rico." },
				],
			},
		],
	},
	{
		id: "forms",
		title: "Forms",
		base: "/ui/form",
		overview: "/ui/form",
		groups: [
			{
				title: "Fundamentos",
				items: [
					{ slug: "control", label: "Control", summary: "useFormControl: un campo individual validado con un schema Zod escalar." },
					{ slug: "object", label: "Object", summary: "useFormObject + <Form>: formulario completo, async debounce y bridge de error de negocio." },
					{ slug: "array", label: "Array", summary: "useFormArray: los 12 métodos de FormArray + arrays de objetos con move/swap." },
					{ slug: "nested", label: "Nested", summary: "Objeto + array anidados a 3 niveles, modo edición vía .default().", status: "new" },
				],
			},
			{
				title: "Components",
				items: [
					{ slug: "fieldset", label: "Fieldset", summary: "Wrapper visual de campo: label flotante, helper, error y variantes." },
					{ slug: "select", label: "Select", summary: "Fieldset-head + Base UI select. Single y multi selección." },
					{ slug: "slider", label: "Slider", summary: "Fieldset-head + Base UI slider. Thumb simple o rango de 2 thumbs.", status: "new" },
					{ slug: "number-field", label: "NumberField", summary: "Fieldset-head + Base UI number field. Stepper, step/largeStep y scrub-area.", status: "new" },
					{ slug: "otp-field", label: "OtpField", summary: "Fieldset-head + Base UI OTP field. Paste multi-dígito y auto-advance entre slots.", status: "new" },
					{ slug: "combobox", label: "Combobox", summary: "Select filtrable con búsqueda y chips de selección múltiple." },
					{ slug: "date-picker", label: "Date picker", summary: "Input tipeable + calendario en Popover." },
					{ slug: "date-range-picker", label: "Date range picker", summary: "Dos inputs + calendario de rango compartido." },
					{ slug: "switch", label: "Switch", summary: "Toggle booleano estilizado (Base UI) sobre el motor de forms." },
					{ slug: "radio", label: "Radio", summary: "Grupo de radios (Base UI) con orientación y ejes por contexto." },
					{ slug: "checkbox", label: "Checkbox", summary: "Checkbox estilizado (Base UI) con soporte indeterminate." },
				],
			},
		],
	},
];

/** Aplana el árbol a { path, item } para lookups y active-state. */
export function flattenNav(): { path: string; item: NavItem; sectionId: string }[] {
	return NAV.flatMap((section) =>
		section.groups.flatMap((group) => group.items.map((item) => ({ path: `${section.base}/${item.slug}`, item, sectionId: section.id }))),
	);
}
