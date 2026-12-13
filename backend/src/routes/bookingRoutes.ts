import { Router } from 'express';
import type { BookingService } from '../services/bookingService.js';
import { currentUser, requireHost } from '../middleware/auth.js';
import { validate } from '../validation/validate.js';
import { idParamSchema } from '../validation/eventSchemas.js';
import { addSeatsSchema, bookTicketsSchema } from '../validation/bookingSchemas.js';

/** Booking actions nested under an event: /api/events/:id/... */
export function eventBookingRoutes(bookings: BookingService): Router {
  const router = Router();

  router.post('/:id/book', async (req, res) => {
    const { tickets } = validate(bookTicketsSchema, req.body);
    const eventId = validate(idParamSchema, req.params.id);
    res.status(201).json(await bookings.book(currentUser(req).id, eventId, tickets));
  });

  router.post('/:id/add-seats', requireHost, async (req, res) => {
    const { seats } = validate(addSeatsSchema, req.body);
    res.json(await bookings.addSeats(validate(idParamSchema, req.params.id), seats, currentUser(req)));
  });

  return router;
}

/** The current user's bookings: /api/bookings/... */
export function bookingRoutes(bookings: BookingService): Router {
  const router = Router();

  router.get('/me', async (req, res) => {
    res.json(await bookings.listForUser(currentUser(req).id));
  });

  router.post('/:id/cancel', async (req, res) => {
    res.json(await bookings.cancel(currentUser(req).id, validate(idParamSchema, req.params.id)));
  });

  return router;
}
