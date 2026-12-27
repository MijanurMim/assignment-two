import { z } from "zod";
import { MAX_INT } from "../../utils/validate.js";

const requiredText = z.string().trim().min(1, "Must not be empty");

export const createEventSchema = z.object({
  title: requiredText.max(255),
  description: requiredText,
  category: requiredText.max(255),
  date: z
    .union(
      [z.iso.datetime({ offset: true }), z.iso.date()],
      "Must be an ISO date, e.g. 2026-12-10T10:00:00.000Z",
    )
    .transform((value) => new Date(value)),
  location: requiredText,
  total_seats: z.int().min(1, "Must be at least 1").max(MAX_INT),
  price: z
    .number()
    .min(0, "Must be 0 or greater")
    .max(99999999.99)
    .refine(
      (value) => Number(value.toFixed(2)) === value,
      "Must have at most 2 decimal places",
    ),
});

export const updateEventSchema = createEventSchema
  .partial()
  .refine(
    (value) => Object.values(value).some((field) => field !== undefined),
    "At least one updatable field is required",
  );

export const eventQuerySchema = z.object({
  search: z.string().trim().optional(),
});
