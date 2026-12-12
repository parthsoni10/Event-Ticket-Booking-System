const asyncHandler = require('../../utils/asyncHandler');

/**
 * Bookings controller
 * @param {BookingsService} bookingsService - Bookings service
 */
class BookingsController {
  constructor(bookingsService) {
    this.bookingsService = bookingsService;
  }

  /**
   * Book tickets for an event
   */
  bookTickets = asyncHandler(async (req, res) => {
    const booking = await this.bookingsService.bookTickets(req.user.id, req.params.id, req.body.tickets);
    res.status(201).json(booking);
  });

  /**
   * Get current user's bookings
   */
  getMyBookings = asyncHandler(async (req, res) => {
    const { page = 1, limit = 10 } = req.query;
    const result = await this.bookingsService.getMyBookings(req.user.id, { 
      page: parseInt(page), 
      limit: parseInt(limit) 
    });
    
    const totalPages = Math.ceil(result.total / result.limit);
    res.json({
      data: result.bookings,
      pagination: {
        page: result.page,
        limit: result.limit,
        total: result.total,
        totalPages,
        hasNext: result.page < totalPages,
        hasPrev: result.page > 1
      }
    });
  });

  /**
   * Cancel a booking
   */
  cancelBooking = asyncHandler(async (req, res) => {
    const booking = await this.bookingsService.cancelBooking(req.params.id, req.user.id);
    res.json(booking);
  });
}

module.exports = BookingsController;