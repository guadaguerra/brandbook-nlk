import { cn } from "@/helpers/cn";
import { Separator as BaseSeparator } from "@base-ui/react/separator";
import { separatorVariants } from "./variants";

// Separator: divisor accesible a lectores de pantalla (D-14). Este wrapper NO lleva la directiva
// client propia -- el .js compilado de Base UI's Separator ya la trae internamente (verificado),
// así que el wrapper queda como Server Component: React renderiza el componente cliente hijo sin
// problema. Sin estado ni handlers acá, es puramente decorativo.

export type SeparatorProps = React.ComponentProps<typeof BaseSeparator>;

export function Separator({ className, orientation = "horizontal", ...props }: SeparatorProps) {
	return <BaseSeparator orientation={orientation} className={cn(separatorVariants({ orientation }), className)} {...props} />;
}
