import { Avatar, AvatarGroup } from "@/components/avatar";
import { ColorUI } from "@/types/ui";
import { Example, Section } from "./common";

const AVATAR_COLORS: ColorUI[] = ["default", "primary", "secondary", "accent", "success", "warning", "danger", "info"];

const AVATAR_VARIANTS = ["solid", "soft", "outline", "glass"] as const;

const AVATAR_SIZES = ["xs", "sm", "md", "lg", "xl"] as const;

const AVATAR_EXAMPLES = [
	["John Doe", "https://i.pravatar.cc/150?img=1"],
	["Jane Smith", null],
	["Alice Johnson", "https://i.pravatar.cc/150?img=3"],
	["Bob Brown", null],
	["Carol Davis", "https://i.pravatar.cc/150?img=5"],
] as const;

const NAMES = ["Alice Smith", "Bob Wilson", "Carol Martinez", "Dan Lee"] as const;

const OVERFLOW_NAMES = [...NAMES, "Erin Chavez", "Frank Ortiz"] as const;

export function AvatarSection() {
	return (
		<Section title="Avatar">
			<Example title="Colores × variantes" description="Matriz de los 8 colores por las 4 variantes, más una fila con imagen (fallback).">
				<table>
					<thead>
						<tr>
							<th className="text-left text-sm font-semibold capitalize">Colors/Variants</th>
							{AVATAR_VARIANTS.map((variant) => (
								<th className="text-center text-sm font-semibold capitalize" key={variant}>
									{variant}
								</th>
							))}
						</tr>
					</thead>
					<tbody>
						{AVATAR_COLORS.map((color) => (
							<tr key={color}>
								<td className="text-left text-sm font-semibold capitalize">{color}</td>
								{AVATAR_VARIANTS.map((variant) => (
									<td key={variant} className="text-center py-1">
										<Avatar alt={color} key={color} variant={variant} color={color} />
									</td>
								))}
							</tr>
						))}
						<tr key="test-avatar">
							<td className="text-left text-sm font-semibold capitalize">with img</td>
							{AVATAR_VARIANTS.map((variant) => (
								<td key={variant} className="text-center py-1">
									<Avatar src="https://i.pravatar.cc/150?img=1" alt="John Doe" variant={variant} color="primary" />
								</td>
							))}
						</tr>
					</tbody>
				</table>
			</Example>

			<Example title="Tamaños" description="Eje size: xs · sm · md · lg · xl.">
				<div className="flex items-end gap-md">
					{AVATAR_SIZES.map((size) => (
						<Avatar key={size} alt={size.split("").join(" ")} size={size} />
					))}
				</div>
			</Example>

			<Example title="Avatar group" description="Avatares apilados con solapamiento; fallback a iniciales cuando no hay imagen.">
				<AvatarGroup>
					{AVATAR_EXAMPLES.map((example) => (
						<Avatar key={example[0]} alt={example[0]} name={example[0]} src={example[1] || ""} size="md" />
					))}
				</AvatarGroup>
			</Example>

			<Example title="Avatar group con overflow" description="Con `max`, el resto de los avatares colapsa en un chip +N del mismo size/variant/color que el primer hermano.">
				<AvatarGroup max={3}>
					{OVERFLOW_NAMES.map((fullName) => (
						<Avatar key={fullName} alt={fullName} name={fullName} size="md" color="primary" />
					))}
				</AvatarGroup>
			</Example>

			<Example title="Fallback de ícono" description="Sin `name` ni `alt` con contenido resoluble, se muestra un ícono de fallback en vez del signo de interrogación crudo.">
				<div className="flex items-end gap-md">
					<Avatar alt="" size="md" />
					<Avatar alt="   " name="   " size="lg" color="secondary" />
				</div>
			</Example>

			<Example title="Status accesible" description="El anillo de status es sólo visual -- `statusLabel` agrega el texto sr-only equivalente para lectores de pantalla (inspeccionar el DOM para verlo).">
				<div className="flex items-end gap-md">
					<Avatar alt="Alice Smith" name="Alice Smith" size="md" status="active" statusLabel="Activo" />
					<Avatar alt="Bob Wilson" name="Bob Wilson" size="md" status="error" statusLabel="Con error" />
					<Avatar alt="Carol Martinez" name="Carol Martinez" size="md" status="pending" statusLabel="Pendiente" />
				</div>
			</Example>
		</Section>
	);
}
