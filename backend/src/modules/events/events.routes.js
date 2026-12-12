const express = require('express');
const validate = require('../../middleware/validate');
const authenticate = require('../../middleware/authenticate');
const authorizeAdmin = require('../../middleware/authorizeAdmin');
const { 
  createEventSchema, 
  updateEventSchema, 
  eventIdSchema, 
  addSeatsSchema, 
  searchEventsSchema 
} = require('./events.schemas');

/**
 * Creates events routes
 * @param {EventsController} eventsController - Events controller
 * @returns {Router} Express router
 */
function createEventsRoutes(eventsController) {
  const router = express.Router();

  // All event routes require authentication
  router.use(authenticate);

  // Search must come before /:id to avoid capturing "search" as an ID
  router.get('/search', validate(searchEventsSchema), eventsController.searchEvents);

  // Upcoming events (paginated, sorted by date)
  router.get('/', eventsController.getUpcomingEvents);

  // Get single event
  router.get('/:id', validate(eventIdSchema), eventsController.getEventById);

  // Admin only routes
  router.post('/', authorizeAdmin, validate(createEventSchema), eventsController.createEvent);
  router.put('/:id', authorizeAdmin, validate(updateEventSchema), eventsController.updateEvent);
  router.delete('/:id', authorizeAdmin, validate(eventIdSchema), eventsController.deleteEvent);
  router.post('/:id/add-seats', authorizeAdmin, validate(addSeatsSchema), eventsController.addSeats);

  // Authenticated user routes
  router.post('/:id/book', validate(eventIdSchema), eventsController.bookTickets);

  return router;
}

module.exports = createEventsRoutes;