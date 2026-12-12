const swaggerJsdoc = require('swagger-jsdoc');

const options = {
  definition: {
    openapi: '3.0.0',
    info: {
      title: 'Event Ticket Booking System API',
      version: '1.0.0',
      description: 'API documentation for the Event Ticket Booking System',
    },
    servers: [
      {
        url: 'http://localhost:3000',
        description: 'Development server',
      },
    ],
    components: {
      securitySchemes: {
        bearerAuth: {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT',
        },
      },
      schemas: {
        User: {
          type: 'object',
          properties: {
            id: { type: 'string', format: 'uuid' },
            name: { type: 'string' },
            email: { type: 'string', format: 'email' },
            role: { type: 'string', enum: ['USER', 'ADMIN'] },
            createdAt: { type: 'string', format: 'date-time' },
          },
        },
        Event: {
          type: 'object',
          properties: {
            id: { type: 'string', format: 'uuid' },
            code: { type: 'string' },
            name: { type: 'string' },
            venue: { type: 'string' },
            category: { type: 'string', enum: ['CONCERT', 'CONFERENCE', 'SPORTS', 'THEATRE'] },
            startsAt: { type: 'string', format: 'date-time' },
            price: { type: 'number', format: 'float' },
            totalSeats: { type: 'integer' },
            seatsAvailable: { type: 'integer' },
            createdAt: { type: 'string', format: 'date-time' },
            updatedAt: { type: 'string', format: 'date-time' },
          },
        },
        Booking: {
          type: 'object',
          properties: {
            id: { type: 'string', format: 'uuid' },
            userId: { type: 'string', format: 'uuid' },
            eventId: { type: 'string', format: 'uuid' },
            tickets: { type: 'integer' },
            ticketPriceCents: { type: 'integer' },
            totalPriceCents: { type: 'integer' },
            status: { type: 'string', enum: ['CONFIRMED', 'CANCELLED'] },
            bookedAt: { type: 'string', format: 'date-time' },
            cancelledAt: { type: 'string', format: 'date-time', nullable: true },
            event: { $ref: '#/components/schemas/Event' },
          },
        },
        Error: {
          type: 'object',
          properties: {
            error: {
              type: 'object',
              properties: {
                code: { type: 'string' },
                message: { type: 'string' },
                details: { type: 'object' },
              },
            },
          },
        },
        PaginatedResponse: {
          type: 'object',
          properties: {
            data: { type: 'array', items: {} },
            pagination: {
              type: 'object',
              properties: {
                page: { type: 'integer' },
                limit: { type: 'integer' },
                total: { type: 'integer' },
                totalPages: { type: 'integer' },
                hasNext: { type: 'boolean' },
                hasPrev: { type: 'boolean' },
              },
            },
          },
        },
      },
    },
    security: [
      {
        bearerAuth: [],
      },
    ],
  },
  apis: ['./src/modules/**/*.routes.js', './src/modules/**/*.schemas.js'],
};

const swaggerSpec = swaggerJsdoc(options);

module.exports = swaggerSpec;