const { prisma } = require('../../config/db');

/**
 * Events repository for database operations
 */
class EventsRepository {
  constructor(db = null) {
    this.db = db || prisma;
  }

  /**
   * Creates a new event
   * @param {Object} data - Event data
   * @returns {Promise<Object>} Created event
   */
  async create(data) {
    return this.db.event.create({ data });
  }

  /**
   * Finds an event by ID
   * @param {string} id - Event ID
   * @returns {Promise<Object|null>} Event or null
   */
  async findById(id) {
    return this.db.event.findUnique({ where: { id } });
  }

  /**
   * Finds an event by code (case-insensitive)
   * @param {string} code - Event code
   * @returns {Promise<Object|null>} Event or null
   */
  async findByCode(code) {
    return this.db.event.findUnique({ where: { code: code.toUpperCase() } });
  }

  /**
   * Finds events with filters and pagination
   * @param {Object} filters - Filter options
   * @returns {Promise<Object>} Events and pagination info
   */
  async findMany(filters = {}) {
    const { where, orderBy, skip, take } = filters;
    const [events, total] = await this.db.$transaction([
      this.db.event.findMany({ where, orderBy, skip, take }),
      this.db.event.count({ where })
    ]);
    return { events, total };
  }

  /**
   * Updates an event
   * @param {string} id - Event ID
   * @param {Object} data - Data to update
   * @returns {Promise<Object>} Updated event
   */
  async update(id, data) {
    return this.db.event.update({ where: { id }, data });
  }

  /**
   * Deletes an event
   * @param {string} id - Event ID
   * @returns {Promise<Object>} Deleted event
   */
  async delete(id) {
    return this.db.event.delete({ where: { id } });
  }

  /**
   * Checks if an event code exists (excluding a specific event ID)
   * @param {string} code - Event code
   * @param {string} [excludeId] - Event ID to exclude
   * @returns {Promise<boolean>} True if code exists
   */
  async codeExists(code, excludeId = null) {
    const event = await this.db.event.findUnique({ where: { code: code.toUpperCase() } });
    if (!event) return false;
    if (excludeId && event.id === excludeId) return false;
    return true;
  }

  /**
   * Adds seats to an event (increments both totalSeats and seatsAvailable)
   * @param {string} id - Event ID
   * @param {number} seats - Number of seats to add
   * @returns {Promise<Object>} Updated event
   */
  async addSeats(id, seats) {
    return this.db.event.update({
      where: { id },
      data: {
        totalSeats: { increment: seats },
        seatsAvailable: { increment: seats }
      }
    });
  }

  /**
   * Attempts to book seats atomically (conditional update)
   * @param {string} id - Event ID
   * @param {number} tickets - Number of tickets to book
   * @returns {Promise<Object|null>} Updated event if successful, null if not enough seats
   */
  async bookSeats(id, tickets) {
    try {
      return await this.db.event.update({
        where: {
          id,
          seatsAvailable: { gte: tickets }
        },
        data: {
          seatsAvailable: { decrement: tickets }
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
   * Returns seats to an event (for cancellation)
   * @param {string} id - Event ID
   * @param {number} tickets - Number of tickets to return
   * @returns {Promise<Object>} Updated event
   */
  async returnSeats(id, tickets) {
    return this.db.event.update({
      where: { id },
      data: {
        seatsAvailable: { increment: tickets }
      }
    });
  }

  /**
   * Checks if event has confirmed bookings
   * @param {string} id - Event ID
   * @returns {Promise<boolean>} True if has confirmed bookings
   */
  async hasConfirmedBookings(id) {
    const count = await this.db.booking.count({
      where: { eventId: id, status: 'CONFIRMED' }
    });
    return count > 0;
  }
}

module.exports = EventsRepository;