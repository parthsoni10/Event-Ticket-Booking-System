const { z } = require('zod');

const bookSchema = z.object({
  body: z.object({
    tickets: z.number().int().min(1, 'Tickets must be at least 1')
  }),
  params: z.object({
    id: z.string().uuid('Invalid event ID')
  })
});

const cancelBookingSchema = z.object({
  params: z.object({
    id: z.string().uuid('Invalid booking ID')
  })
});

const myBookingsSchema = z.object({
  query: z.object({
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(10)
  })
});

module.exports = {
  bookSchema,
  cancelBookingSchema,
  myBookingsSchema
};