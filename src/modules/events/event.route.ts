import { Router } from "express";
import auth from "../../middleware/auth.js";
import { USER_ROLE } from "../../types/index.js";
import { eventController } from "./event.controller.js";

const router = Router();

// /api/v1/events
router.post("/", auth(USER_ROLE.organizer), eventController.createEvent);
router.get("/", eventController.getAllEvents);
router.get("/:id", eventController.getSingleEvent);

router.patch("/:id", auth(), eventController.updateEvent);
router.delete("/:id", auth(), eventController.deleteEvent);

export const eventRoute = router;
