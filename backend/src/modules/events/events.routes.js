const express = require('express');
const validate = require('../../middleware/validate');
const authenticate = require('../../middleware/authenticate');
const authorizeAdmin = require('../../middleware/authorizeAdmin');
const {
  createEventSchema,
  updateEventSchema,
  eventIdSchema,
  addSeatsSchema,
  listEventsSchema,
  searchEventsSchema
} = require('./events.schemas');
const { bookSchema } = require('../bookings/bookings.schemas');

/**
 * Creates events routes
 * @param {EventsController} eventsController - Events controller
 * @param {BookingsController} [bookingsController] - Bookings controller for booking tickets
 * @returns {Router} Express router
 */
function createEventsRoutes(eventsController, bookingsController = null) {
  const router = express.Router();

  // All event routes require authentication
  router.use(authenticate);

  // Search must come before /:id to avoid capturing "search" as an ID
  router.get('/search', validate(searchEventsSchema, 'query'), eventsController.searchEvents);

  // Upcoming events (paginated, sorted by date)
  router.get('/', validate(listEventsSchema, 'query'), eventsController.getUpcomingEvents);

  // Get single event
  router.get('/:id', validate(eventIdSchema, 'params'), eventsController.getEventById);

  // Admin only routes
  router.post('/', authorizeAdmin, validate(createEventSchema, 'body'), eventsController.createEvent);
  router.put(
    '/:id',
    authorizeAdmin,
    validate(eventIdSchema, 'params'),
    validate(updateEventSchema, 'body'),
    eventsController.updateEvent
  );
  router.delete('/:id', authorizeAdmin, validate(eventIdSchema, 'params'), eventsController.deleteEvent);
  router.post(
    '/:id/add-seats',
    authorizeAdmin,
    validate(eventIdSchema, 'params'),
    validate(addSeatsSchema, 'body'),
    eventsController.addSeats
  );

  // Authenticated user routes - create booking record + decrement seats atomically
  router.post(
    '/:id/book',
    validate(eventIdSchema, 'params'),
    validate(bookSchema, 'body'),
    bookingsController ? bookingsController.bookTickets : eventsController.bookTickets
  );

  return router;
}

module.exports = createEventsRoutes;