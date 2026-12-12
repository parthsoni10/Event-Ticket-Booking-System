const { getTestDb } = require('./testDb');
const { hashPassword } = require('../../src/utils/password');
const { toCents } = require('../../src/utils/money');

/**
 * Creates a test user
 * @param {Object} [overrides] - Properties to override
 * @returns {Promise<Object>} Created user
 */
async function createUser(overrides = {}) {
  const db = getTestDb();
  const passwordHash = await hashPassword(overrides.password || 'password123');
  return db.user.create({
    data: {
      name: overrides.name || 'Test User',
      email: overrides.email || `test${Date.now()}@example.com`,
      passwordHash,
      role: overrides.role || 'USER'
    }
  });
}

/**
 * Creates a test event
 * @param {Object} [overrides] - Properties to override
 * @returns {Promise<Object>} Created event
 */
async function createEvent(overrides = {}) {
  const db = getTestDb();
  const priceCents = overrides.priceCents !== undefined ? overrides.priceCents : toCents(overrides.price || 99.99);
  const totalSeats = overrides.totalSeats || 100;
  return db.event.create({
    data: {
      code: overrides.code || `EVT${Date.now()}`,
      name: overrides.name || 'Test Event',
      venue: overrides.venue || 'Test Venue',
      category: overrides.category || 'CONCERT',
      startsAt: overrides.startsAt || new Date(Date.now() + 86400000), // Tomorrow
      priceCents,
      totalSeats,
      seatsAvailable: overrides.seatsAvailable !== undefined ? overrides.seatsAvailable : totalSeats
    }
  });
}

/**
 * Creates a test booking
 * @param {Object} [overrides] - Properties to override
 * @returns {Promise<Object>} Created booking
 */
async function createBooking(overrides = {}) {
  const db = getTestDb();
  
  // Create user if not provided
  const user = overrides.user || await createUser();
  
  // Create event if not provided
  const event = overrides.event || await createEvent({
    seatsAvailable: overrides.tickets || 2
  });
  
  const tickets = overrides.tickets || 1;
  const ticketPriceCents = overrides.ticketPriceCents || event.priceCents;
  const totalPriceCents = ticketPriceCents * tickets;
  
  return db.booking.create({
    data: {
      userId: user.id,
      eventId: event.id,
      tickets,
      ticketPriceCents,
      totalPriceCents,
      status: overrides.status || 'CONFIRMED'
    }
  });
}

module.exports = {
  createUser,
  createEvent,
  createBooking
};