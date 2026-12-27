import type { PoolClient } from "pg";
import { pool, withTransaction } from "../../db/index.js";
import type { IAuthUser } from "../../types/index.js";
import AppError from "../../utils/AppError.js";
import validate from "../../utils/validate.js";
import type { IEvent } from "./event.interface.js";
import { updateEventSchema } from "./event.validation.js";

const createEventIntoDB = async (payload: IEvent, organizerId: number) => {
  const { title, description, category, date, location, total_seats, price } =
    payload;

  // $6 is used twice: available_seats starts equal to total_seats
  const result = await pool.query(
    `
    INSERT INTO events
      (title, description, category, date, location, total_seats, available_seats, price, organizer_id)
    VALUES ($1, $2, $3, $4, $5, $6, $6, $7, $8)
    RETURNING *
    `,
    [
      title,
      description,
      category,
      date,
      location,
      total_seats,
      price,
      organizerId,
    ],
  );
  return result.rows[0];
};

const getAllEventsFromDB = async (search?: string) => {
  if (!search) {
    const result = await pool.query(
      `SELECT * FROM events ORDER BY created_at DESC, id DESC`,
    );
    return result.rows;
  }

  // Escape % and _ so they are searched as normal characters, not as wildcards
  const pattern = `%${search.replace(/[\\%_]/g, "\\$&")}%`;
  const result = await pool.query(
    `
    SELECT * FROM events
    WHERE title ILIKE $1 OR description ILIKE $1
    ORDER BY created_at DESC, id DESC
    `,
    [pattern],
  );
  return result.rows;
};

const getSingleEventFromDB = async (id: number) => {
  const result = await pool.query(
    `
    SELECT e.*, u.name AS organizer_name, u.email AS organizer_email
    FROM events e
    JOIN users u ON u.id = e.organizer_id
    WHERE e.id = $1
    `,
    [id],
  );
  if (result.rowCount === 0) {
    throw new AppError(404, "Event not found");
  }

  const { organizer_name, organizer_email, created_at, updated_at, ...event } =
    result.rows[0];
  return {
    ...event,
    organizer: {
      id: event.organizer_id,
      name: organizer_name,
      email: organizer_email,
    },
    created_at,
    updated_at,
  };
};

// Locks the event row until the transaction ends, so no booking can change
// the seats in between. Checks existence (404) first, then ownership (403).
const lockOwnEvent = async (
  client: PoolClient,
  id: number,
  user: IAuthUser,
) => {
  const result = await client.query(
    `SELECT * FROM events WHERE id = $1 FOR UPDATE`,
    [id],
  );
  if (result.rowCount === 0) {
    throw new AppError(404, "Event not found");
  }
  if (user.role !== "organizer" || result.rows[0].organizer_id !== user.id) {
    throw new AppError(403, "You are not the organizer of this event");
  }
};

const countSoldTickets = async (client: PoolClient, eventId: number) => {
  const result = await client.query(
    `
    SELECT COALESCE(SUM(tickets_booked), 0)::INT AS sold
    FROM bookings
    WHERE event_id = $1 AND status = 'confirmed'
    `,
    [eventId],
  );
  return result.rows[0].sold as number;
};

const updateEventIntoDB = async (
  id: number,
  body: unknown,
  user: IAuthUser,
) => {
  return withTransaction(async (client) => {
    await lockOwnEvent(client, id, user);

    // Validated here and not in the controller, so 404 and 403 come before 400
    const payload = validate(updateEventSchema, body);

    // Column names come from the schema, never from the client. Values stay parameterized.
    const changes: Record<string, unknown> = Object.fromEntries(
      Object.entries(payload).filter(([, value]) => value !== undefined),
    );

    if (payload.total_seats !== undefined) {
      const sold = await countSoldTickets(client, id);
      if (payload.total_seats < sold) {
        throw new AppError(
          400,
          `total_seats cannot be lower than the ${sold} tickets already sold`,
        );
      }
      changes.available_seats = payload.total_seats - sold;
    }

    const columns = Object.keys(changes);
    const setClause = columns
      .map((column, index) => `${column} = $${index + 1}`)
      .join(", ");

    const result = await client.query(
      `
      UPDATE events
      SET ${setClause}, updated_at = NOW()
      WHERE id = $${columns.length + 1}
      RETURNING *
      `,
      [...Object.values(changes), id],
    );
    return result.rows[0];
  });
};

const deleteEventFromDB = async (id: number, user: IAuthUser) => {
  await withTransaction(async (client) => {
    await lockOwnEvent(client, id, user);

    if ((await countSoldTickets(client, id)) > 0) {
      throw new AppError(
        400,
        "Cannot delete an event that has confirmed bookings",
      );
    }

    // Cancelled bookings are removed by ON DELETE CASCADE
    await client.query(`DELETE FROM events WHERE id = $1`, [id]);
  });
};

export const eventService = {
  createEventIntoDB,
  getAllEventsFromDB,
  getSingleEventFromDB,
  updateEventIntoDB,
  deleteEventFromDB,
};
