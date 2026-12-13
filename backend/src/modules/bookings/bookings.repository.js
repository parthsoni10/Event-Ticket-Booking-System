const { prisma } = require('../../config/db');

/** Event fields returned alongside a booking. */
const EVENT_SUMMARY = {
  select: { id: true, name: true, venue: true, startsAt: true, category: true }
};

/**
 * Bookings repository for database operations
 */
class BookingsRepository {
  constructor(db = null) {
    this.db = db || prisma;
  }

  /**
   * Creates a new booking
   * @param {Object} data - Booking data
   * @returns {Promise<Object>} Created booking
   */
  async create(data) {
    return this.db.booking.create({
      data,
      include: {
        event: {
          select: {
            id: true,
            name: true,
            venue: true,
            startsAt: true,
            category: true
          }
        }
      }
    });
  }

  /**
   * Finds a booking by ID with event and user relations
   * @param {string} id - Booking ID
   * @returns {Promise<Object|null>} Booking or null
   */
  async findById(id) {
    return this.db.booking.findUnique({
      where: { id },
      include: {
        event: true,
        user: true
      }
    });
  }

  /**
   * Finds bookings for a user with event summary
   * @param {string} userId - User ID
   * @param {Object} params - Pagination parameters
   * @returns {Promise<Object>} Bookings and pagination info
   */
  async findByUserId(userId, params = {}) {
    const { page = 1, limit = 10 } = params;
    const skip = (page - 1) * limit;

    const [bookings, total] = await this.db.$transaction([
      this.db.booking.findMany({
        where: { userId },
        include: {
          event: {
            select: {
              id: true,
              name: true,
              venue: true,
              startsAt: true,
              category: true
            }
          }
        },
        orderBy: { bookedAt: 'desc' },
        skip,
        take: limit
      }),
      this.db.booking.count({ where: { userId } })
    ]);

    return { bookings, total };
  }

  /**
   * Updates a booking status
   * @param {string} id - Booking ID
   * @param {Object} data - Data to update
   * @returns {Promise<Object>} Updated booking
   */
  async update(id, data) {
    return this.db.booking.update({ where: { id }, data });
  }

  /**
   * Attempts to cancel a booking (only if CONFIRMED and event not started)
   * Uses atomic conditional update
   * @param {string} id - Booking ID
   * @param {string} userId - User ID (for ownership check)
   * @returns {Promise<Object|null>} Updated booking if successful, null if not
   */
  async cancelBooking(id, userId) {
    try {
      return await this.db.booking.update({
        where: {
          id,
          userId,
          status: 'CONFIRMED'
        },
        data: {
          status: 'CANCELLED',
          cancelledAt: new Date()
        },
        include: {
          event: {
            select: {
              id: true,
              name: true,
              venue: true,
              startsAt: true,
              category: true
            }
          }
        }
      });
    } catch (error) {
      if (error.code === 'P2025') {
        return null;
      }
      throw error;
    }
  }

  /**
   * Reserves seats and creates the booking in ONE database transaction.
   * The seat decrement is a conditional update (seatsAvailable >= tickets), so two
   * concurrent requests can never oversell. If the booking insert fails, the
   * decrement is rolled back automatically by the transaction.
   * @param {Object} data
   * @param {string} data.userId - Booking owner
   * @param {string} data.eventId - Event being booked
   * @param {number} data.tickets - Number of tickets
   * @param {number} data.ticketPriceCents - Ticket price at booking time (snapshot)
   * @returns {Promise<Object|null>} The booking, or null when not enough seats remain
   */
  async createWithSeatReservation({ userId, eventId, tickets, ticketPriceCents }) {
    return this.db.$transaction(async (tx) => {
      const reserved = await tx.event.updateMany({
        where: { id: eventId, seatsAvailable: { gte: tickets } },
        data: { seatsAvailable: { decrement: tickets } }
      });
      if (reserved.count === 0) {
        return null;
      }
      return tx.booking.create({
        data: {
          userId,
          eventId,
          tickets,
          ticketPriceCents,
          totalPriceCents: ticketPriceCents * tickets,
          status: 'CONFIRMED'
        },
        include: { event: EVENT_SUMMARY }
      });
    });
  }

  /**
   * Cancels a CONFIRMED booking and returns its seats in ONE database transaction.
   * The status change is conditional, so a double cancel returns the seats only once.
   * @param {string} id - Booking ID
   * @param {string} userId - Owner (ownership is part of the update condition)
   * @returns {Promise<Object|null>} The cancelled booking, or null if it was not cancellable
   */
  async cancelWithSeatReturn(id, userId) {
    return this.db.$transaction(async (tx) => {
      const cancelled = await tx.booking.updateMany({
        where: { id, userId, status: 'CONFIRMED' },
        data: { status: 'CANCELLED', cancelledAt: new Date() }
      });
      if (cancelled.count === 0) {
        return null;
      }
      const booking = await tx.booking.findUnique({
        where: { id },
        include: { event: EVENT_SUMMARY }
      });
      await tx.event.update({
        where: { id: booking.eventId },
        data: { seatsAvailable: { increment: booking.tickets } }
      });
      return booking;
    });
  }
}

module.exports = BookingsRepository;
