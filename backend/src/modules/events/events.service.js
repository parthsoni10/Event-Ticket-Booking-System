const { toCents } = require('../../utils/money');
const { ConflictError, NotFoundError, BadRequestError } = require('../../errors/AppError');
const { now } = require('../../utils/clock');

/**
 * Events service with business logic
 * @param {EventsRepository} eventsRepository - Events repository
 */
class EventsService {
  constructor(eventsRepository) {
    this.eventsRepository = eventsRepository;
  }

  /**
   * Creates a new event
   * @param {Object} data - Event data
   * @returns {Promise<Object>} Created event
   */
  async createEvent(data) {
    const { code, name, venue, category, startsAt, price, totalSeats } = data;

    // Validate price
    if (price < 0) {
      throw new BadRequestError('Price must be non-negative');
    }

    // Validate total seats
    if (!Number.isInteger(totalSeats) || totalSeats < 1) {
      throw new BadRequestError('Total seats must be a positive integer');
    }

    // Check for duplicate code (case-insensitive)
    const existingEvent = await this.eventsRepository.findByCode(code);
    if (existingEvent) {
      throw new ConflictError('Event code already exists', { field: 'code' });
    }

    const event = await this.eventsRepository.create({
      code: code.toUpperCase(),
      name,
      venue,
      category,
      startsAt: new Date(startsAt),
      priceCents: toCents(price),
      totalSeats,
      seatsAvailable: totalSeats
    });

    return event;
  }

  /**
   * Gets upcoming events with pagination
   * @param {Object} params - Pagination parameters
   * @returns {Promise<Object>} Paginated events
   */
  async getUpcomingEvents(params = {}) {
    const { page = 1, limit = 10 } = params;
    const skip = (page - 1) * limit;

    const nowDate = now();
    const { events, total } = await this.eventsRepository.findMany({
      where: {
        startsAt: { gte: nowDate }
      },
      orderBy: { startsAt: 'asc' },
      skip,
      take: limit
    });

    return { events, total, page, limit };
  }

  /**
   * Searches events with filters
   * @param {Object} query - Search query parameters
   * @returns {Promise<Object>} Paginated filtered events
   */
  async searchEvents(query) {
    const { page = 1, limit = 10, q, venue, category, dateFrom, dateTo, minPrice, maxPrice } = query;
    const skip = (page - 1) * limit;

    // Validate date range
    if (dateFrom && dateTo && new Date(dateFrom) > new Date(dateTo)) {
      throw new BadRequestError('dateFrom must be before dateTo');
    }

    // Validate price range
    if (minPrice !== undefined && maxPrice !== undefined && minPrice > maxPrice) {
      throw new BadRequestError('minPrice must be less than or equal to maxPrice');
    }

    const where = {};

    if (q) {
      where.name = { contains: q, mode: 'insensitive' };
    }
    if (venue) {
      where.venue = { contains: venue, mode: 'insensitive' };
    }
    if (category) {
      where.category = category;
    }
    if (dateFrom || dateTo) {
      where.startsAt = {};
      if (dateFrom) where.startsAt.gte = new Date(dateFrom);
      if (dateTo) where.startsAt.lte = new Date(dateTo);
    }
    if (minPrice !== undefined || maxPrice !== undefined) {
      where.priceCents = {};
      if (minPrice !== undefined) where.priceCents.gte = toCents(minPrice);
      if (maxPrice !== undefined) where.priceCents.lte = toCents(maxPrice);
    }

    const { events, total } = await this.eventsRepository.findMany({
      where,
      orderBy: { startsAt: 'asc' },
      skip,
      take: limit
    });

    return { events, total, page, limit };
  }

  /**
   * Gets an event by ID
   * @param {string} id - Event ID
   * @returns {Promise<Object>} Event
   */
  async getEventById(id) {
    const event = await this.eventsRepository.findById(id);
    if (!event) {
      throw new NotFoundError('Event not found');
    }
    return event;
  }

  /**
   * Updates an event
   * @param {string} id - Event ID
   * @param {Object} data - Update data
   * @returns {Promise<Object>} Updated event
   */
  async updateEvent(id, data) {
    const event = await this.getEventById(id);
    const { code, name, venue, category, startsAt, price } = data;

    // Check for duplicate code if changing code
    if (code && code.toUpperCase() !== event.code) {
      const existingEvent = await this.eventsRepository.findByCode(code);
      if (existingEvent) {
        throw new ConflictError('Event code already exists', { field: 'code' });
      }
    }

    const updateData = {};
    if (code) updateData.code = code.toUpperCase();
    if (name) updateData.name = name;
    if (venue) updateData.venue = venue;
    if (category) updateData.category = category;
    if (startsAt) updateData.startsAt = new Date(startsAt);
    if (price !== undefined) updateData.priceCents = toCents(price);

    return this.eventsRepository.update(id, updateData);
  }

  /**
   * Deletes an event
   * @param {string} id - Event ID
   * @returns {Promise<void>}
   */
  async deleteEvent(id) {
    await this.getEventById(id);

    // Check for confirmed bookings
    const hasBookings = await this.eventsRepository.hasConfirmedBookings(id);
    if (hasBookings) {
      throw new ConflictError('Cannot delete event with confirmed bookings');
    }

    await this.eventsRepository.delete(id);
  }

  /**
   * Adds seats to an event
   * @param {string} id - Event ID
   * @param {number} seats - Number of seats to add
   * @returns {Promise<Object>} Updated event
   */
  async addSeats(id, seats) {
    await this.getEventById(id);

    if (!Number.isInteger(seats) || seats < 1) {
      throw new BadRequestError('Seats must be a positive integer');
    }

    return this.eventsRepository.addSeats(id, seats);
  }

  /**
   * Books tickets for an event
   * @param {string} id - Event ID
   * @param {number} tickets - Number of tickets
   * @returns {Promise<Object>} Updated event
   */
  async bookTickets(id, tickets) {
    const event = await this.getEventById(id);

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
    const updatedEvent = await this.eventsRepository.bookSeats(id, tickets);
    if (!updatedEvent) {
      throw new ConflictError('Not enough seats available');
    }

    return updatedEvent;
  }
}

module.exports = EventsService;