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
      const dateToValue = /^\d{4}-\d{2}-\d{2}$/.test(query.dateTo)
        ? `${query.dateTo}T23:59:59.999Z`
        : query.dateTo;
      where.startsAt.lte = new Date(dateToValue);
    }
  }

  const hasMinPrice = query.minPrice !== undefined && query.minPrice !== '' && !Number.isNaN(Number(query.minPrice));
  const hasMaxPrice = query.maxPrice !== undefined && query.maxPrice !== '' && !Number.isNaN(Number(query.maxPrice));

  if (hasMinPrice || hasMaxPrice) {
    where.priceCents = {};
    if (hasMinPrice) {
      where.priceCents.gte = toCents(Number(query.minPrice));
    }
    if (hasMaxPrice) {
      where.priceCents.lte = toCents(Number(query.maxPrice));
    }
  }

  return where;
}

module.exports = { buildEventFilter };