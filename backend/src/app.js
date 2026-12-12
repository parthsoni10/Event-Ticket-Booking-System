const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const rateLimit = require('express-rate-limit');
const swaggerUi = require('swagger-ui-express');
const env = require('./config/env');
const swaggerSpec = require('./config/swagger');
const errorHandler = require('./middleware/errorHandler');
const notFound = require('./middleware/notFound');

// Import routes
const createAuthRoutes = require('./modules/auth/auth.routes');
const createEventsRoutes = require('./modules/events/events.routes');
const createBookingsRoutes = require('./modules/bookings/bookings.routes');
const UserRepository = require('./modules/auth/user.repository');
const AuthService = require('./modules/auth/auth.service');
const AuthController = require('./modules/auth/auth.controller');
const EventsRepository = require('./modules/events/events.repository');
const EventsService = require('./modules/events/events.service');
const EventsController = require('./modules/events/events.controller');
const BookingsRepository = require('./modules/bookings/bookings.repository');
const BookingsService = require('./modules/bookings/bookings.service');
const BookingsController = require('./modules/bookings/bookings.controller');

/**
 * Creates and configures the Express application
 * @returns {Express} Configured Express app
 */
function createApp() {
  const app = express();

  // Security middleware
  app.use(helmet());

  // CORS
  app.use(cors({
    origin: env.frontendUrl,
    credentials: true
  }));

  // Request logging
  app.use(morgan('dev'));

  // Body parsing
  app.use(express.json({ limit: '100kb' }));
  app.use(express.urlencoded({ extended: true, limit: '100kb' }));

  // Rate limiting for auth routes
  const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 100, // limit each IP to 100 requests per windowMs
    message: {
      error: {
        code: 'RATE_LIMIT_EXCEEDED',
        message: 'Too many requests, please try again later'
      }
    },
    standardHeaders: true,
    legacyHeaders: false
  });

  // Health check endpoint
  app.get('/api/health', (req, res) => {
    res.json({ status: 'ok' });
  });

  // Swagger API docs
  app.use('/api/docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec));

  // Initialize auth module
  const userRepository = new UserRepository();
  const authService = new AuthService(userRepository);
  const authController = new AuthController(authService);
  const authRoutes = createAuthRoutes(authController);

  // Apply auth rate limiter to auth routes
  app.use('/api/auth', authLimiter);
  app.use('/api/auth', authRoutes);

  // Initialize events module
  const eventsRepository = new EventsRepository();
  const eventsService = new EventsService(eventsRepository);
  const eventsController = new EventsController(eventsService);
  const eventsRoutes = createEventsRoutes(eventsController);

  app.use('/api/events', eventsRoutes);

  // Initialize bookings module
  const bookingsRepository = new BookingsRepository();
  const bookingsService = new BookingsService(bookingsRepository, eventsRepository);
  const bookingsController = new BookingsController(bookingsService);
  const bookingsRoutes = createBookingsRoutes(bookingsController);

  app.use('/api', bookingsRoutes);

  // 404 handler
  app.use(notFound);

  // Error handler
  app.use(errorHandler);

  return app;
}

module.exports = { createApp };