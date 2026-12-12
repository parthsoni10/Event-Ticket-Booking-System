// Global setup for Jest
// Runs once before all test suites

const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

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
      cwd: __dirname + '/../..',
      env: {
        ...process.env,
        DATABASE_URL: process.env.TEST_DATABASE_URL
      },
      stdio: 'inherit'
    });
    console.log('Test database migrations applied');
  } catch (error) {
    console.error('Failed to apply test database migrations:', error.message);
    throw error;
  }
};