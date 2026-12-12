const { AppError } = require('../errors/AppError');
const { ZodError } = require('zod');

/**
 * Global error handler middleware
 * @param {Error} err - Error object
 * @param {Object} req - Express request object
 * @param {Object} res - Express response object
 * @param {Function} next - Express next function
 */
function errorHandler(err, req, res, _next) {
  // Handle body-parser JSON syntax errors
  if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
    return res.status(400).json({
      error: {
        code: 'BAD_REQUEST',
        message: 'Invalid JSON format'
      }
    });
  }

  // Handle body-parser oversized payload errors
  if (err.type === 'entity.too.large') {
    return res.status(413).json({
      error: {
        code: 'PAYLOAD_TOO_LARGE',
        message: 'Request body too large'
      }
    });
  }

  // Handle Zod validation errors
  if (err instanceof ZodError) {
    const details = err.errors.map(e => ({
      field: e.path.join('.'),
      message: e.message
    }));
    return res.status(400).json({
      error: {
        code: 'BAD_REQUEST',
        message: 'Validation failed',
        details
      }
    });
  }

  // Handle Prisma errors - wrap in try-catch to avoid issues if Prisma not loaded
  try {
    const { Prisma } = require('@prisma/client');
    if (err instanceof Prisma.PrismaClientKnownRequestError) {
      // Unique constraint violation
      if (err.code === 'P2002') {
        const field = err.meta?.target?.[0] || 'field';
        return res.status(409).json({
          error: {
            code: 'CONFLICT',
            message: `${field} already exists`,
            details: { field }
          }
        });
      }
      // Foreign key constraint violation
      if (err.code === 'P2003') {
        return res.status(400).json({
          error: {
            code: 'BAD_REQUEST',
            message: 'Invalid reference',
            details: { field: err.meta?.field_name }
          }
        });
      }
      // Check constraint violation
      if (err.code === 'P2004') {
        return res.status(400).json({
          error: {
            code: 'BAD_REQUEST',
            message: 'Constraint violation',
            details: { constraint: err.meta?.constraint }
          }
        });
      }
    }

    // Handle Prisma validation errors
    if (err instanceof Prisma.PrismaClientValidationError) {
      return res.status(400).json({
        error: {
          code: 'BAD_REQUEST',
          message: 'Invalid data provided'
        }
      });
    }
  } catch (e) {
    // Prisma not available, skip Prisma error handling
  }

  // Handle AppError (our custom errors)
  if (err instanceof AppError) {
    const hasDetails = err.details && (
      (Array.isArray(err.details) && err.details.length > 0) ||
      (typeof err.details === 'object' && Object.keys(err.details).length > 0)
    );
    return res.status(err.statusCode).json({
      error: {
        code: err.code,
        message: err.message,
        ...(hasDetails && { details: err.details })
      }
    });
  }

  // Handle JWT errors
  if (err.name === 'JsonWebTokenError') {
    return res.status(401).json({
      error: {
        code: 'UNAUTHORIZED',
        message: 'Invalid token'
      }
    });
  }

  if (err.name === 'TokenExpiredError') {
    return res.status(401).json({
      error: {
        code: 'UNAUTHORIZED',
        message: 'Token expired'
      }
    });
  }

  // Log unexpected errors
  console.error('Unexpected error:', err);

  // Default 500 error
  res.status(500).json({
    error: {
      code: 'INTERNAL_SERVER_ERROR',
      message: 'An unexpected error occurred'
    }
  });
}

module.exports = errorHandler;