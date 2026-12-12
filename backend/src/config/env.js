require('dotenv').config();

/**
 * Validates and exports environment configuration
 * @returns {Object} Validated environment variables
 */
function validateEnv() {
  const required = [
    'DATABASE_URL',
    'TEST_DATABASE_URL',
    'JWT_SECRET',
    'JWT_EXPIRES_IN',
    'PORT'
  ];

  const missing = required.filter(key => !process.env[key]);
  if (missing.length > 0) {
    throw new Error(`Missing required environment variables: ${missing.join(', ')}`);
  }

  return {
    databaseUrl: process.env.DATABASE_URL,
    testDatabaseUrl: process.env.TEST_DATABASE_URL,
    jwtSecret: process.env.JWT_SECRET,
    jwtExpiresIn: process.env.JWT_EXPIRES_IN,
    port: parseInt(process.env.PORT, 10),
    nodeEnv: process.env.NODE_ENV || 'development',
    adminEmail: process.env.ADMIN_EMAIL,
    adminPassword: process.env.ADMIN_PASSWORD,
    adminName: process.env.ADMIN_NAME,
    frontendUrl: process.env.FRONTEND_URL || 'http://localhost:5173'
  };
}

module.exports = validateEnv();