const express = require('express');
const validate = require('../../middleware/validate');
const authenticate = require('../../middleware/authenticate');
const { bookSchema, cancelBookingSchema, myBookingsSchema } = require('./bookings.schemas');

/**
 * Creates bookings routes
 * @param {BookingsController} bookingsController - Bookings controller
 * @returns {Router} Express router
 */
function createBookingsRoutes(bookingsController) {
  const router = express.Router();

  // All booking routes require authentication
  router.use(authenticate);

  // Book tickets for an event
  router.post('/events/:id/book', validate(bookSchema), bookingsController.bookTickets);

  // Get current user's bookings
  router.get('/me', validate(myBookingsSchema), bookingsController.getMyBookings);

  // Cancel a booking
  router.post('/bookings/:id/cancel', validate(cancelBookingSchema), bookingsController.cancelBooking);

  return router;
}

module.exports = createBookingsRoutes;