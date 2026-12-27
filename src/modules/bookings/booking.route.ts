import { Router } from "express";
import auth from "../../middleware/auth.js";
import { bookingController } from "./booking.controller.js";

const router = Router();

// /api/v1/bookings
router.post("/", auth(), bookingController.createBooking);
router.get("/", auth(), bookingController.getUserBookings);
router.patch("/:id/cancel", auth(), bookingController.cancelBooking);

export const bookingRoute = router;
