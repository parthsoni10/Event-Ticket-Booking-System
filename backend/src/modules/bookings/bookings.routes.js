const express = require('express');
const validate = require('../../middleware/validate');
const authenticate = require('../../middleware/authenticate');
const { cancelBookingSchema, myBookingsSchema } = require('./bookings.schemas');

/**
 * Creates bookings routes
 * @param {BookingsController} bookingsController - Bookings controller
 * @returns {Router} Express router
 */
function createBookingsRoutes(bookingsController) {
  const router = express.Router();

  // All booking routes require authentication
  router.use(authenticate);

  // Get current user's bookings
  router.get('/me', validate(myBookingsSchema, 'query'), bookingsController.getMyBookings);

  // Cancel a booking
  router.post('/:id/cancel', validate(cancelBookingSchema, 'params'), bookingsController.cancelBooking);

  return router;
}

module.exports = createBookingsRoutes;