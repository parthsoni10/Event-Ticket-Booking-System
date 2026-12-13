const { z } = require('zod');

const bookSchema = z.object({
  tickets: z.coerce.number().int().min(1, 'Tickets must be at least 1')
});

const cancelBookingSchema = z.object({
  id: z.string().uuid('Invalid booking ID')
});

const myBookingsSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10)
});

module.exports = {
  bookSchema,
  cancelBookingSchema,
  myBookingsSchema
};