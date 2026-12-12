const { PrismaClient } = require('@prisma/client');
const env = require('./env');

/**
 * Creates a Prisma client instance
 * @param {string} databaseUrl - Database connection URL
 * @returns {PrismaClient} Prisma client instance
 */
function createPrismaClient(databaseUrl = env.databaseUrl) {
  return new PrismaClient({
    datasources: {
      db: {
        url: databaseUrl
      }
    },
    log: env.nodeEnv === 'development' ? ['query', 'error', 'warn'] : ['error']
  });
}

// Default client for production/development
const prisma = createPrismaClient();

/**
 * Creates a test database client
 * @returns {PrismaClient} Test database client
 */
function createTestClient() {
  return createPrismaClient(env.testDatabaseUrl);
}

module.exports = {
  prisma,
  createPrismaClient,
  createTestClient
};