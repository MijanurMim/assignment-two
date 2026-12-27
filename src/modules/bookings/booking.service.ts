import { pool, withTransaction } from "../../db/index.js";
import AppError from "../../utils/AppError.js";
import type { IBooking } from "./booking.interface.js";

const createBookingIntoDB = async (payload: IBooking, userId: number) => {
  const { event_id, tickets_booked } = payload;

  return withTransaction(async (client) => {
    // FOR UPDATE makes simultaneous bookings of one event wait for each other,
    // so the last seat can never be sold twice
    const eventResult = await client.query(
      `SELECT * FROM events WHERE id = $1 FOR UPDATE`,
      [event_id],
    );
    const event = eventResult.rows[0];

    if (!event) {
      throw new AppError(404, "Event not found");
    }
    if (event.organizer_id === userId) {
      throw new AppError(
        403,
        "Organizers cannot book tickets for their own events",
      );
    }
    if (event.date <= new Date()) {
      throw new AppError(400, "This event has already passed");
    }
    if (event.available_seats < tickets_booked) {
      throw new AppError(400, "Insufficient available seats for this event");
    }

    await client.query(
      `
      UPDATE events
      SET available_seats = available_seats - $1, updated_at = NOW()
      WHERE id = $2
      `,
      [tickets_booked, event_id],
    );

    // Postgres multiplies the price as an exact decimal, without float rounding errors
    const bookingResult = await client.query(
      `
      INSERT INTO bookings (event_id, attendee_id, tickets_booked, total_price, status)
      VALUES ($1, $2, $3::INT, $4::NUMERIC * $3::INT, 'confirmed')
      RETURNING *
      `,
      [event_id, userId, tickets_booked, event.price],
    );
    return bookingResult.rows[0];
  });
};

const getUserBookingsFromDB = async (userId: number) => {
  const result = await pool.query(
    `
    SELECT b.id, b.tickets_booked, b.total_price, b.status, b.created_at,
           e.id AS event_id, e.title, e.date, e.location
    FROM bookings b
    JOIN events e ON e.id = b.event_id
    WHERE b.attendee_id = $1
    ORDER BY b.created_at DESC, b.id DESC
    `,
    [userId],
  );

  return result.rows.map((row) => ({
    id: row.id,
    event: {
      id: row.event_id,
      title: row.title,
      date: row.date,
      location: row.location,
    },
    tickets_booked: row.tickets_booked,
    total_price: row.total_price,
    status: row.status,
    created_at: row.created_at,
  }));
};

const cancelBookingIntoDB = async (id: number, userId: number) => {
  return withTransaction(async (client) => {
    // Locked, so cancelling twice at the same time cannot return the seats twice
    const bookingResult = await client.query(
      `SELECT * FROM bookings WHERE id = $1 FOR UPDATE`,
      [id],
    );
    const booking = bookingResult.rows[0];

    if (!booking) {
      throw new AppError(404, "Booking not found");
    }
    if (booking.attendee_id !== userId) {
      throw new AppError(403, "This booking belongs to another user");
    }
    if (booking.status === "cancelled") {
      throw new AppError(409, "Booking is already cancelled");
    }

    const eventResult = await client.query(
      `SELECT date FROM events WHERE id = $1 FOR UPDATE`,
      [booking.event_id],
    );
    if (eventResult.rows[0].date <= new Date()) {
      throw new AppError(
        400,
        "Cannot cancel a booking after the event has started",
      );
    }

    await client.query(
      `
      UPDATE events
      SET available_seats = available_seats + $1, updated_at = NOW()
      WHERE id = $2
      `,
      [booking.tickets_booked, booking.event_id],
    );

    const result = await client.query(
      `
      UPDATE bookings
      SET status = 'cancelled', updated_at = NOW()
      WHERE id = $1
      RETURNING *
      `,
      [id],
    );
    return result.rows[0];
  });
};

export const bookingService = {
  createBookingIntoDB,
  getUserBookingsFromDB,
  cancelBookingIntoDB,
};
