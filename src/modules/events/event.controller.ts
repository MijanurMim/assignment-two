import type { Request, Response } from "express";
import sendResponse from "../../utils/sendResponse.js";
import validate, { validateId } from "../../utils/validate.js";
import { eventService } from "./event.service.js";
import { createEventSchema, eventQuerySchema } from "./event.validation.js";

// req.user! is safe on protected routes: the auth middleware always sets it

const createEvent = async (req: Request, res: Response) => {
  const payload = validate(createEventSchema, req.body);
  const result = await eventService.createEventIntoDB(payload, req.user!.id);

  sendResponse(res, {
    statusCode: 201,
    success: true,
    message: "Event created successfully",
    data: result,
  });
};

const getAllEvents = async (req: Request, res: Response) => {
  const { search } = validate(eventQuerySchema, req.query);
  const result = await eventService.getAllEventsFromDB(search);

  sendResponse(res, {
    statusCode: 200,
    success: true,
    message: "Events retrieved successfully",
    data: result,
  });
};

const getSingleEvent = async (req: Request, res: Response) => {
  const id = validateId(req.params);
  const result = await eventService.getSingleEventFromDB(id);

  sendResponse(res, {
    statusCode: 200,
    success: true,
    message: "Event retrieved successfully",
    data: result,
  });
};

const updateEvent = async (req: Request, res: Response) => {
  const id = validateId(req.params);
  const result = await eventService.updateEventIntoDB(id, req.body, req.user!);

  sendResponse(res, {
    statusCode: 200,
    success: true,
    message: "Event updated successfully",
    data: result,
  });
};

const deleteEvent = async (req: Request, res: Response) => {
  const id = validateId(req.params);
  await eventService.deleteEventFromDB(id, req.user!);

  sendResponse(res, {
    statusCode: 200,
    success: true,
    message: "Event deleted successfully",
    data: null,
  });
};

export const eventController = {
  createEvent,
  getAllEvents,
  getSingleEvent,
  updateEvent,
  deleteEvent,
};
