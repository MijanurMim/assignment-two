import { z } from "zod";
import { USER_ROLE } from "../../types/index.js";

const email = z.string().trim().max(255).pipe(z.email("Must be a valid email"));

export const signupSchema = z.object({
  name: z.string().trim().min(1, "Name is required").max(255),
  email,
  password: z
    .string()
    .min(1, "Password is required")
    .refine(
      (value) => Buffer.byteLength(value) <= 72,
      "Must be at most 72 bytes",
    ),
  role: z.enum(USER_ROLE).default(USER_ROLE.attendee),
});

export const loginSchema = z.object({
  email,
  password: z.string().min(1, "Password is required"),
});
