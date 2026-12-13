// Global setup for Jest
// Runs once before all test suites

const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '../../.env') });

module.exports = async function globalSetup() {
  console.log('Running global setup...');
  
  // Check if Prisma schema exists
  const schemaPath = path.join(__dirname, '../../prisma/schema.prisma');
  if (!fs.existsSync(schemaPath)) {
    console.log('Prisma schema not found, skipping migrations (Module 0)');
    return;
  }
  
  // Run Prisma migrations on test database
  try {
    execSync('npx prisma migrate deploy', {
      cwd: path.join(__dirname, '../..'),
      env: {
        ...process.env,
        DATABASE_URL: process.env.TEST_DATABASE_URL
      },
      stdio: 'inherit'
    });
    console.log('Test database migrations applied');
  } catch (error) {
    console.warn('Could not apply test database migrations (database may not be running):', error.message);
    console.warn('Tests will run but may fail with connection errors');
    // Don't throw - let tests run and fail naturally
  }
};