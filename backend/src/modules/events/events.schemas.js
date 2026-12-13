const { z } = require('zod');

const emptyToUndefined = (val) => (val === '' || val === null ? undefined : val);

const createEventSchema = z.object({
  code: z.string().trim().min(1, 'Code is required').max(20).toUpperCase(),
  name: z.string().trim().min(1, 'Name is required').max(200),
  venue: z.string().trim().min(1, 'Venue is required').max(200),
  category: z.enum(['CONCERT', 'CONFERENCE', 'SPORTS', 'THEATRE']),
  startsAt: z.string().refine((val) => !Number.isNaN(Date.parse(val)), 'Invalid date format'),
  price: z.coerce.number().min(0, 'Price must be non-negative'),
  totalSeats: z.coerce.number().int().min(1, 'Total seats must be at least 1')
});

const updateEventSchema = z.object({
  code: z.string().trim().min(1, 'Code is required').max(20).toUpperCase().optional(),
  name: z.string().trim().min(1, 'Name is required').max(200).optional(),
  venue: z.string().trim().min(1, 'Venue is required').max(200).optional(),
  category: z.enum(['CONCERT', 'CONFERENCE', 'SPORTS', 'THEATRE']).optional(),
  startsAt: z.string().refine((val) => !Number.isNaN(Date.parse(val)), 'Invalid date format').optional(),
  price: z.coerce.number().min(0, 'Price must be non-negative').optional()
  // totalSeats and seatsAvailable are NOT updatable via this endpoint
});

const eventIdSchema = z.object({
  id: z.string().uuid('Invalid event ID')
});

const addSeatsSchema = z.object({
  seats: z.coerce.number().int().min(1, 'Seats must be at least 1')
});

const listEventsSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10),
  includePast: z.preprocess((v) => v === 'true' || v === true, z.boolean()).default(false)
});

const searchEventsSchema = z.object({
  q: z.preprocess(emptyToUndefined, z.string().trim().optional()),
  venue: z.preprocess(emptyToUndefined, z.string().trim().optional()),
  category: z.preprocess(
    emptyToUndefined,
    z.enum(['CONCERT', 'CONFERENCE', 'SPORTS', 'THEATRE']).optional()
  ),
  dateFrom: z.preprocess(
    emptyToUndefined,
    z.string().refine((val) => !Number.isNaN(Date.parse(val)), 'Invalid dateFrom format').optional()
  ),
  dateTo: z.preprocess(
    emptyToUndefined,
    z.string().refine((val) => !Number.isNaN(Date.parse(val)), 'Invalid dateTo format').optional()
  ),
  minPrice: z.preprocess(
    emptyToUndefined,
    z.coerce.number().min(0, 'minPrice must be non-negative').optional()
  ),
  maxPrice: z.preprocess(
    emptyToUndefined,
    z.coerce.number().min(0, 'maxPrice must be non-negative').optional()
  ),
  includePast: z.preprocess((v) => v === 'true' || v === true, z.boolean()).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10)
});

module.exports = {
  createEventSchema,
  updateEventSchema,
  eventIdSchema,
  addSeatsSchema,
  listEventsSchema,
  searchEventsSchema
};