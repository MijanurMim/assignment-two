import { z } from "zod";
import { USER_ROLE } from "../../types/index.js";
import { requiredText } from "../../utils/validators.js";

export const signupSchema = z.object({
  name: requiredText,
  email: z.email("Must be a valid email address"),
  password: z
    .string()
    .min(1, "Must not be empty")
    // bcrypt silently ignores everything after 72 bytes.
    .refine(
      (value) => Buffer.byteLength(value) <= 72,
      "Must be at most 72 bytes",
    ),
  role: z.enum(USER_ROLE).default(USER_ROLE.attendee),
});

export const loginSchema = z.object({
  email: z.email("Must be a valid email address"),
  password: z.string().min(1, "Must not be empty"),
});

export type SignupInput = z.infer<typeof signupSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
