const { ConflictError, NotFoundError, ForbiddenError, BadRequestError } = require('../../errors/AppError');
const { now } = require('../../utils/clock');

/**
 * Bookings service with business logic
 * @param {BookingsRepository} bookingsRepository - Bookings repository
 * @param {EventsRepository} eventsRepository - Events repository
 */
class BookingsService {
  constructor(bookingsRepository, eventsRepository) {
    this.bookingsRepository = bookingsRepository;
    this.eventsRepository = eventsRepository;
  }

  /**
   * Books tickets for an event
   * Uses transaction for atomicity
   * @param {string} userId - User ID
   * @param {string} eventId - Event ID
   * @param {number} tickets - Number of tickets
   * @returns {Promise<Object>} Created booking
   */
  async bookTickets(userId, eventId, tickets) {
    // This will be implemented using Prisma transaction in the actual implementation
    // For now, the controller will call the repository methods
    // The actual transaction logic is in the repository's bookSeats method
    
    const event = await this.eventsRepository.findById(eventId);
    if (!event) {
      throw new NotFoundError('Event not found');
    }

    // Check event not started
    if (event.startsAt <= now()) {
      throw new ConflictError('Event has already started');
    }

    // Validate ticket count
    if (!Number.isInteger(tickets) || tickets < 1) {
      throw new BadRequestError('Tickets must be a positive integer');
    }

    // Check availability
    if (tickets > event.seatsAvailable) {
      throw new ConflictError('Not enough seats available');
    }

    // Atomic booking - will return null if not enough seats
    const updatedEvent = await this.eventsRepository.bookSeats(eventId, tickets);
    if (!updatedEvent) {
      throw new ConflictError('Not enough seats available');
    }

    // Create booking with price snapshot (compensate seats if creation fails)
    try {
      const booking = await this.bookingsRepository.create({
        userId,
        eventId,
        tickets,
        ticketPriceCents: event.priceCents,
        totalPriceCents: event.priceCents * tickets,
        status: 'CONFIRMED'
      });

      return booking;
    } catch (error) {
      await this.eventsRepository.returnSeats(eventId, tickets);
      throw error;
    }
  }

  /**
   * Gets user's bookings with event summary
   * @param {string} userId - User ID
   * @param {Object} params - Pagination parameters
   * @returns {Promise<Object>} Paginated bookings
   */
  async getMyBookings(userId, params = {}) {
    const { bookings, total } = await this.bookingsRepository.findByUserId(userId, params);
    return { bookings, total, ...params };
  }

  /**
   * Cancels a booking
   * @param {string} bookingId - Booking ID
   * @param {string} userId - User ID (owner)
   * @returns {Promise<Object>} Cancelled booking
   */
  async cancelBooking(bookingId, userId) {
    const booking = await this.bookingsRepository.findById(bookingId);
    if (!booking) {
      throw new NotFoundError('Booking not found');
    }

    // Check ownership
    if (booking.userId !== userId) {
      throw new ForbiddenError('You can only cancel your own bookings');
    }

    // Check status
    if (booking.status !== 'CONFIRMED') {
      throw new ConflictError('Booking is already cancelled');
    }

    // Check event not started
    if (booking.event.startsAt <= now()) {
      throw new ConflictError('Cannot cancel booking for event that has already started');
    }

    // Cancel booking (atomic conditional update)
    const cancelledBooking = await this.bookingsRepository.cancelBooking(bookingId, userId);
    if (!cancelledBooking) {
      throw new ConflictError('Booking cannot be cancelled');
    }

    // Return seats to event
    await this.eventsRepository.returnSeats(booking.eventId, booking.tickets);

    return cancelledBooking;
  }
}

module.exports = BookingsService;