// Jest global setup
// This runs once before all tests

// Set test environment variables
process.env.NODE_ENV = 'test';
process.env.DATABASE_URL = process.env.TEST_DATABASE_URL || 'postgresql://ticketbooking:ticketbooking@localhost:5432/ticketbooking_test?schema=public';
process.env.JWT_SECRET = 'test-secret-key-for-testing-only';
process.env.JWT_EXPIRES_IN = '1h';
process.env.PORT = '3001';
process.env.ADMIN_EMAIL = 'admin@example.com';
process.env.ADMIN_PASSWORD = 'admin123';
process.env.ADMIN_NAME = 'Admin User';
process.env.FRONTEND_URL = 'http://localhost:5173';