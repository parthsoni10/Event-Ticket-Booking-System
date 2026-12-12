/**
 * Builds pagination metadata
 * @param {number} page - Current page (1-indexed)
 * @param {number} limit - Items per page
 * @param {number} total - Total number of items
 * @returns {Object} Pagination metadata
 */
function buildPagination(page, limit, total) {
  const totalPages = Math.ceil(total / limit);
  return {
    page,
    limit,
    total,
    totalPages,
    hasNext: page < totalPages,
    hasPrev: page > 1
  };
}

/**
 * Parses and validates pagination query parameters
 * @param {Object} query - Query parameters
 * @param {Object} [options] - Options
 * @param {number} [options.defaultLimit=10] - Default limit
 * @param {number} [options.maxLimit=100] - Maximum limit
 * @returns {Object} Parsed pagination params
 */
function parsePagination(query, options = {}) {
  const { defaultLimit = 10, maxLimit = 100 } = options;
  const page = Math.max(1, parseInt(query.page, 10) || 1);
  const limit = Math.min(maxLimit, Math.max(1, parseInt(query.limit, 10) || defaultLimit));
  return { page, limit };
}

/**
 * Calculates offset for database queries
 * @param {number} page - Current page (1-indexed)
 * @param {number} limit - Items per page
 * @returns {number} Offset
 */
function getOffset(page, limit) {
  return (page - 1) * limit;
}

module.exports = {
  buildPagination,
  parsePagination,
  getOffset
};