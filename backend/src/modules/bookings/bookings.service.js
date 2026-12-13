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
   * Books tickets for an event.
   * Rule checks run first; the seat reservation and booking insert then happen
   * atomically inside the repository (one database transaction).
   * @param {string} userId - User ID
   * @param {string} eventId - Event ID
   * @param {number} tickets - Number of tickets
   * @returns {Promise<Object>} Created booking
   * @throws {NotFoundError|ConflictError|BadRequestError}
   */
  async bookTickets(userId, eventId, tickets) {
    const event = await this.eventsRepository.findById(eventId);
    if (!event) {
      throw new NotFoundError('Event not found');
    }

    if (event.startsAt <= now()) {
      throw new ConflictError('Event has already started');
    }

    if (!Number.isInteger(tickets) || tickets < 1) {
      throw new BadRequestError('Tickets must be a positive integer');
    }

    if (tickets > event.seatsAvailable) {
      throw new ConflictError('Not enough seats available');
    }

    // Authoritative check: the conditional update inside the transaction decides,
    // because seats may have been taken since the read above.
    const booking = await this.bookingsRepository.createWithSeatReservation({
      userId,
      eventId,
      tickets,
      ticketPriceCents: event.priceCents
    });
    if (!booking) {
      throw new ConflictError('Not enough seats available');
    }
    return booking;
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

    // Status change and seat return happen together in one transaction
    const cancelledBooking = await this.bookingsRepository.cancelWithSeatReturn(bookingId, userId);
    if (!cancelledBooking) {
      throw new ConflictError('Booking cannot be cancelled');
    }

    return cancelledBooking;
  }
}

module.exports = BookingsService;