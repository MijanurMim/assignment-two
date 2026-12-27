import cors from "cors";
import express, {
  type Application,
  type Request,
  type Response,
} from "express";
import { initDB } from "./db/index.js";
import globalErrorHandler from "./middleware/globalErrorHandler.js";
import logger from "./middleware/logger.js";
import notFound from "./middleware/notFound.js";
import { authRoute } from "./modules/auth/auth.route.js";
// import { bookingRoute } from "./modules/bookings/booking.route.js";
// import { eventRoute } from "./modules/events/event.route.js";

const app: Application = express();

app.use(cors());
app.use(express.json());
app.use(logger);

app.get("/", (req: Request, res: Response) => {
  res.status(200).json({
    success: true,
    message: "EventHive API is running",
  });
});

app.use("/api/v1", async (req, res, next) => {
  await initDB();
  next();
});

app.use("/api/v1/auth", authRoute);
// app.use("/api/v1/events", eventRoute);
// app.use("/api/v1/bookings", bookingRoute);

app.use(notFound);

// Global Error Handling Middleware
app.use(globalErrorHandler);

export default app;
