const { ZodError } = require('zod');
const { BadRequestError } = require('../errors/AppError');

/**
 * Creates validation middleware for a Zod schema
 * @param {ZodSchema} schema - Zod schema to validate against
 * @param {'body'|'query'|'params'} source - Request property to validate
 * @returns {Function} Express middleware
 */
function validate(schema, source = 'body') {
  return (req, res, next) => {
    try {
      const data = req[source];
      const result = schema.parse(data);
      req[source] = result;
      next();
    } catch (error) {
      if (error instanceof ZodError) {
        const details = error.errors.map(err => ({
          field: err.path.join('.'),
          message: err.message
        }));
        next(new BadRequestError('Validation failed', { details }));
      } else {
        next(error);
      }
    }
  };
}

module.exports = validate;