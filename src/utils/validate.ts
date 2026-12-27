import { z } from "zod";
import AppError from "./AppError.js";

// Returns the parsed value, or throws a 400 that lists every invalid field
const validate = <T>(schema: z.ZodType<T>, value: unknown): T => {
  const result = schema.safeParse(value ?? {});
  if (!result.success) {
    throw new AppError(
      400,
      "Validation Error",
      result.error.issues.map((issue) => ({
        field: issue.path.join(".") || "body",
        message: issue.message,
      })),
    );
  }
  return result.data;
};

export const MAX_INT = 2147483647; // Largest value of a Postgres INT

const idParams = z.object({
  id: z
    .string()
    .regex(/^\d+$/, "Must be a positive integer")
    .transform(Number)
    .refine((id) => id >= 1 && id <= MAX_INT, "Must be a positive integer"),
});

export const validateId = (params: unknown): number =>
  validate(idParams, params).id;

export default validate;
