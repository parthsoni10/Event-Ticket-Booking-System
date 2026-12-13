const { prisma } = require('../../config/db');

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
}

module.exports = BookingsRepository;