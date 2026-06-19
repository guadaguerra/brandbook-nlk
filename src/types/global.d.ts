import { ComponentPropsWithoutRef, ComponentPropsWithRef, ElementType, PropsWithChildren } from "react";

export type PolymorphicAsProp<E extends ElementType> = {
	as?: E;
};

// Ref typed against the rendered `as` element (button → HTMLButtonElement, a → HTMLAnchorElement, etc.).
export type PolymorphicRef<E extends ElementType> = ComponentPropsWithRef<E>["ref"];

// Polymorphic props: the component's own props `P` win over the `as` element's native props on conflict
// (so `color`/`size`/etc. keep their typed meaning), plus a correctly-typed `as` and `ref`.
// `P` defaults to {} so existing `PolymorphicProps<E>` usages keep working unchanged.
export type PolymorphicProps<E extends ElementType, P = {}> = P &
	Omit<PropsWithChildren<ComponentPropsWithoutRef<E>>, "as" | keyof P> &
	PolymorphicAsProp<E> & {
		ref?: PolymorphicRef<E>;
	};
