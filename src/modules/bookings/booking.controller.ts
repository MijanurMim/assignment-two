import type { Request, Response } from "express";
import sendResponse from "../../utils/sendResponse.js";
import validate, { validateId } from "../../utils/validate.js";
import { bookingService } from "./booking.service.js";
import { createBookingSchema } from "./booking.validation.js";

// req.user! is safe here: the auth middleware runs on every booking route

const createBooking = async (req: Request, res: Response) => {
  const payload = validate(createBookingSchema, req.body);
  const result = await bookingService.createBookingIntoDB(
    payload,
    req.user!.id,
  );

  sendResponse(res, {
    statusCode: 201,
    success: true,
    message: "Tickets booked successfully",
    data: result,
  });
};

const getUserBookings = async (req: Request, res: Response) => {
  const result = await bookingService.getUserBookingsFromDB(req.user!.id);

  sendResponse(res, {
    statusCode: 200,
    success: true,
    message: "Bookings retrieved successfully",
    data: result,
  });
};

const cancelBooking = async (req: Request, res: Response) => {
  const id = validateId(req.params);
  const result = await bookingService.cancelBookingIntoDB(id, req.user!.id);

  sendResponse(res, {
    statusCode: 200,
    success: true,
    message: "Booking cancelled successfully",
    data: result,
  });
};

export const bookingController = {
  createBooking,
  getUserBookings,
  cancelBooking,
};
