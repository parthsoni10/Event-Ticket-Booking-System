const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const env = require('./config/env');
const errorHandler = require('./middleware/errorHandler');
const notFound = require('./middleware/notFound');

// Import routes (will be added in later modules)
// const authRoutes = require('./modules/auth/auth.routes');
// const eventsRoutes = require('./modules/events/events.routes');
// const bookingsRoutes = require('./modules/bookings/bookings.routes');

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
  app.use(express.json());
  app.use(express.urlencoded({ extended: true }));

  // Health check endpoint
  app.get('/api/health', (req, res) => {
    res.json({ status: 'ok' });
  });

  // Apply auth rate limiter to auth routes (when they exist)
  // app.use('/api/auth', authLimiter);

  // API routes (will be added in later modules)
  // app.use('/api/auth', authRoutes);
  // app.use('/api/events', eventsRoutes);
  // app.use('/api/bookings', bookingsRoutes);

  // 404 handler
  app.use(notFound);

  // Error handler
  app.use(errorHandler);

  return app;
}

module.exports = { createApp };