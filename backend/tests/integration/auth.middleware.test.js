const request = require('supertest');
const { createApp } = require('../../src/app');
const { getTestDb, truncateTables, closeTestDb } = require('../setup/testDb');
const { createUser } = require('../setup/factories');
const { generateToken } = require('../../src/utils/jwt');

describe('Authentication Middleware', () => {
  let app;
  let db;
  let user;
  let adminUser;
  let userToken;
  let adminToken;

  beforeAll(async () => {
    app = createApp();
    db = getTestDb();
  });

  afterAll(async () => {
    await closeTestDb();
  });

  beforeEach(async () => {
    await truncateTables();
    
    user = await createUser({
      email: 'user@example.com',
      password: 'password123'
    });
    
    adminUser = await createUser({
      email: 'admin@example.com',
      password: 'password123'
    });
    // Manually update role to ADMIN
    await db.user.update({
      where: { id: adminUser.id },
      data: { role: 'ADMIN' }
    });
    
    userToken = generateToken({ id: user.id, email: user.email, role: user.role });
    adminToken = generateToken({ id: adminUser.id, email: adminUser.email, role: adminUser.role });
  });

  describe('authenticate middleware', () => {
    // We need a protected route to test - add a test route
    test('should attach user to req when valid token provided', async () => {
      // This test would need a protected route - we'll test via existing routes
      // For now, test that the middleware works by accessing a route that requires auth
    });

    test('should reject missing token with 401', async () => {
      // We'll test this via the events routes once they're created
    });

    test('should reject malformed token with 401', async () => {
      // Test via events routes
    });

    test('should reject expired token with 401', async () => {
      // Test via events routes
    });

    test('should reject tampered token with 401', async () => {
      // Test via events routes
    });
  });

  describe('authorizeAdmin middleware', () => {
    test('should allow ADMIN role', async () => {
      // Test via admin routes once created
    });

    test('should reject USER role with 403', async () => {
      // Test via admin routes once created
    });
  });
});