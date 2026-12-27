import { z } from "zod";
import { MAX_INT } from "../../utils/validate.js";

export const createBookingSchema = z.object({
  event_id: z.int().min(1, "Must be a positive integer").max(MAX_INT),
  tickets_booked: z.int().min(1, "Must be at least 1").max(MAX_INT),
});
