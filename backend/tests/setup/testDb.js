// Test database helper
const { createTestClient } = require('../../src/config/db');

let testDb = null;

/**
 * Gets the test database client
 * @returns {PrismaClient} Test database client
 */
function getTestDb() {
  if (!testDb) {
    testDb = createTestClient();
  }
  return testDb;
}

/**
 * Truncates all tables in the test database
 */
async function truncateTables() {
  const db = getTestDb();
  // Delete in order to respect foreign keys
  await db.booking.deleteMany();
  await db.event.deleteMany();
  await db.user.deleteMany();
}

/**
 * Closes the test database connection
 */
async function closeTestDb() {
  if (testDb) {
    await testDb.$disconnect();
    testDb = null;
  }
}

module.exports = {
  getTestDb,
  truncateTables,
  closeTestDb
};