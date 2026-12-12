const { toCents } = require('../../utils/money');

/**
 * Builds a Prisma where clause from search query parameters
 * Pure function - no side effects, easily testable
 * @param {Object} query - Search query parameters
 * @returns {Object} Prisma where clause
 */
function buildEventFilter(query) {
  const where = {};

  if (query.q) {
    where.name = { contains: query.q, mode: 'insensitive' };
  }

  if (query.venue) {
    where.venue = { contains: query.venue, mode: 'insensitive' };
  }

  if (query.category) {
    where.category = query.category;
  }

  if (query.dateFrom || query.dateTo) {
    where.startsAt = {};
    if (query.dateFrom) {
      where.startsAt.gte = new Date(query.dateFrom);
    }
    if (query.dateTo) {
      where.startsAt.lte = new Date(query.dateTo);
    }
  }

  if (query.minPrice !== undefined || query.maxPrice !== undefined) {
    where.priceCents = {};
    if (query.minPrice !== undefined) {
      where.priceCents.gte = toCents(query.minPrice);
    }
    if (query.maxPrice !== undefined) {
      where.priceCents.lte = toCents(query.maxPrice);
    }
  }

  return where;
}

module.exports = { buildEventFilter };