const { ForbiddenError } = require('../errors/AppError');

/**
 * Admin authorization middleware
 * Requires authenticate middleware to run first
 * @param {Object} req - Express request object
 * @param {Object} res - Express response object
 * @param {Function} next - Express next function
 */
function authorizeAdmin(req, res, next) {
  if (!req.user) {
    return next(new ForbiddenError('Authentication required'));
  }

  if (req.user.role !== 'ADMIN') {
    return next(new ForbiddenError('Admin access required'));
  }

  next();
}

module.exports = authorizeAdmin;