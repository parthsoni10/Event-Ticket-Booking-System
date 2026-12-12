const { fromCents } = require('../../utils/money');

/**
 * Maps database event to API response format
 * @param {Object} event - Database event
 * @returns {Object} API event
 */
function toEventResponse(event) {
  return {
    id: event.id,
    code: event.code,
    name: event.name,
    venue: event.venue,
    category: event.category,
    startsAt: event.startsAt,
    price: fromCents(event.priceCents),
    totalSeats: event.totalSeats,
    seatsAvailable: event.seatsAvailable,
    createdAt: event.createdAt,
    updatedAt: event.updatedAt
  };
}

/**
 * Maps array of database events to API response format
 * @param {Array} events - Database events
 * @returns {Array} API events
 */
function toEventResponseList(events) {
  return events.map(toEventResponse);
}

/**
 * Maps paginated events to API response with pagination metadata
 * @param {Object} data - Paginated data from repository
 * @param {number} page - Current page
 * @param {number} limit - Items per page
 * @returns {Object} Paginated API response
 */
function toPaginatedResponse(data, page, limit) {
  const { events, total } = data;
  const totalPages = Math.ceil(total / limit);
  return {
    data: toEventResponseList(events),
    pagination: {
      page,
      limit,
      total,
      totalPages,
      hasNext: page < totalPages,
      hasPrev: page > 1
    }
  };
}

module.exports = {
  toEventResponse,
  toEventResponseList,
  toPaginatedResponse
};