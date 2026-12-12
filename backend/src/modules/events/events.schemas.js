const { z } = require('zod');

const createEventSchema = z.object({
  body: z.object({
    code: z.string().min(1, 'Code is required').max(20).toUpperCase(),
    name: z.string().min(1, 'Name is required').max(200),
    venue: z.string().min(1, 'Venue is required').max(200),
    category: z.enum(['CONCERT', 'CONFERENCE', 'SPORTS', 'THEATRE']),
    startsAt: z.string().datetime('Invalid date format'),
    price: z.number().min(0, 'Price must be non-negative'),
    totalSeats: z.number().int().min(1, 'Total seats must be at least 1')
  })
});

const updateEventSchema = z.object({
  body: z.object({
    code: z.string().min(1, 'Code is required').max(20).toUpperCase().optional(),
    name: z.string().min(1, 'Name is required').max(200).optional(),
    venue: z.string().min(1, 'Venue is required').max(200).optional(),
    category: z.enum(['CONCERT', 'CONFERENCE', 'SPORTS', 'THEATRE']).optional(),
    startsAt: z.string().datetime('Invalid date format').optional(),
    price: z.number().min(0, 'Price must be non-negative').optional()
    // totalSeats and seatsAvailable are NOT updatable via this endpoint
  }),
  params: z.object({
    id: z.string().uuid('Invalid event ID')
  })
});

const eventIdSchema = z.object({
  params: z.object({
    id: z.string().uuid('Invalid event ID')
  })
});

const addSeatsSchema = z.object({
  body: z.object({
    seats: z.number().int().min(1, 'Seats must be at least 1')
  }),
  params: z.object({
    id: z.string().uuid('Invalid event ID')
  })
});

const searchEventsSchema = z.object({
  query: z.object({
    q: z.string().optional(),
    venue: z.string().optional(),
    category: z.enum(['CONCERT', 'CONFERENCE', 'SPORTS', 'THEATRE']).optional(),
    dateFrom: z.string().datetime('Invalid dateFrom format').optional(),
    dateTo: z.string().datetime('Invalid dateTo format').optional(),
    minPrice: z.number().min(0, 'minPrice must be non-negative').optional(),
    maxPrice: z.number().min(0, 'maxPrice must be non-negative').optional(),
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(10)
  })
});

module.exports = {
  createEventSchema,
  updateEventSchema,
  eventIdSchema,
  addSeatsSchema,
  searchEventsSchema
};