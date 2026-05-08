import z from "zod";

export const SignInBody = z.object({
	email: z.email("auth.email.required"),
	password: z.string().min(1, "auth.password.required"),
});
export type SignInBody = z.input<typeof SignInBody>;

export const SignUpBody = z.object({
	name: z.string().min(1, "auth.name.required"),
	email: z.email("auth.email.required"),
	password: z.string().min(1, "auth.password.required"),
});
export type SignUpBody = z.input<typeof SignUpBody>;

export const ForgotPasswordBody = z.object({
	email: z.email("auth.email.required"),
});
export type ForgotPasswordBody = z.input<typeof ForgotPasswordBody>;

export const ResetPasswordBody = z.object({
	password: z.string().min(1, "auth.password.required"),
	token: z.string().min(1, "auth.token.required"),
});
export type ResetPasswordBody = z.input<typeof ResetPasswordBody>;
