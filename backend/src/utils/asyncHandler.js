/**
 * Wrapper for async route handlers to catch errors automatically
 * @param {Function} fn - Async handler function
 * @returns {Function} Express middleware that catches errors
 */
function asyncHandler(fn) {
  return (req, res, next) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
}

module.exports = asyncHandler;