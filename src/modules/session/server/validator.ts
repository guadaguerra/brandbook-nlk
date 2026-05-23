import z from "zod";

// CR-03 fix: Mongoose schema `lowercase: true` solo aplica a setters de documentos, no a query
// filters. Normalizamos email al borde del validator para que findOne/exists/create todos
// reciban la forma canónica. Sin esto, signUp con "Joe@Example.com" bypassa el exists() check
// (case mismatch), pega E11000 del unique index, se wrappea como 500, se enmascara, y el user
// ve INTERNAL_SERVER_ERROR en vez de EMAIL_TAKEN/409.
//
// Pipeline: string → trim+lowercase → email format check. La normalización va PRIMERO
// porque z.email rechaza whitespace y mayúsculas son válidas pero queremos forma canónica.
const emailField = z
	.string("auth.email.required")
	.transform((s) => s.toLowerCase().trim())
	.pipe(z.email("auth.email.required"));

export const SignInBody = z.object({
	email: emailField,
	password: z.string().min(1, "auth.password.required"),
});
export type SignInBody = z.input<typeof SignInBody>;

export const SignUpBody = z.object({
	name: z.string().min(1, "auth.name.required"),
	email: emailField,
	password: z.string().min(1, "auth.password.required"),
});
export type SignUpBody = z.input<typeof SignUpBody>;

export const ForgotPasswordBody = z.object({
	email: emailField,
});
export type ForgotPasswordBody = z.input<typeof ForgotPasswordBody>;

export const ResetPasswordBody = z.object({
	password: z.string().min(1, "auth.password.required"),
	token: z.string().min(1, "auth.token.required"),
});
export type ResetPasswordBody = z.input<typeof ResetPasswordBody>;
