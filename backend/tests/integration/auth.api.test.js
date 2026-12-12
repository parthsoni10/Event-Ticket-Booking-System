const request = require('supertest');
const { createApp } = require('../../src/app');
const { getTestDb, truncateTables, closeTestDb } = require('../setup/testDb');
const { createUser } = require('../setup/factories');

describe('Authentication', () => {
  let app;
  let db;

  beforeAll(async () => {
    app = createApp();
    db = getTestDb();
  });

  afterAll(async () => {
    await closeTestDb();
  });

  beforeEach(async () => {
    await truncateTables();
  });

  describe('POST /api/auth/register', () => {
    test('should register a new user and return token', async () => {
      const response = await request(app)
        .post('/api/auth/register')
        .send({
          name: 'John Doe',
          email: 'john@example.com',
          password: 'password123'
        })
        .expect(201);

      expect(response.body).toHaveProperty('user');
      expect(response.body.user).toHaveProperty('id');
      expect(response.body.user.name).toBe('John Doe');
      expect(response.body.user.email).toBe('john@example.com');
      expect(response.body.user.role).toBe('USER');
      expect(response.body.user).not.toHaveProperty('passwordHash');
      expect(response.body).toHaveProperty('token');
      expect(typeof response.body.token).toBe('string');
    });

    test('should reject duplicate email with 409', async () => {
      await request(app)
        .post('/api/auth/register')
        .send({
          name: 'John Doe',
          email: 'john@example.com',
          password: 'password123'
        })
        .expect(201);

      const response = await request(app)
        .post('/api/auth/register')
        .send({
          name: 'Jane Doe',
          email: 'john@example.com',
          password: 'password123'
        })
        .expect(409);

      expect(response.body.error.code).toBe('CONFLICT');
      expect(response.body.error.message).toBe('Email already registered');
    });

    test('should reject invalid email with 400', async () => {
      const response = await request(app)
        .post('/api/auth/register')
        .send({
          name: 'John Doe',
          email: 'invalid-email',
          password: 'password123'
        })
        .expect(400);

      expect(response.body.error.code).toBe('BAD_REQUEST');
    });

    test('should reject short password with 400', async () => {
      const response = await request(app)
        .post('/api/auth/register')
        .send({
          name: 'John Doe',
          email: 'john@example.com',
          password: 'short'
        })
        .expect(400);

      expect(response.body.error.code).toBe('BAD_REQUEST');
    });

    test('should reject missing name with 400', async () => {
      const response = await request(app)
        .post('/api/auth/register')
        .send({
          email: 'john@example.com',
          password: 'password123'
        })
        .expect(400);

      expect(response.body.error.code).toBe('BAD_REQUEST');
    });

    test('should not allow setting role from request body', async () => {
      const response = await request(app)
        .post('/api/auth/register')
        .send({
          name: 'John Doe',
          email: 'john@example.com',
          password: 'password123',
          role: 'ADMIN'
        })
        .expect(201);

      expect(response.body.user.role).toBe('USER');
    });
  });

  describe('POST /api/auth/login', () => {
    beforeEach(async () => {
      await createUser({
        email: 'login@example.com',
        password: 'password123'
      });
    });

    test('should login successfully and return token', async () => {
      const response = await request(app)
        .post('/api/auth/login')
        .send({
          email: 'login@example.com',
          password: 'password123'
        })
        .expect(200);

      expect(response.body).toHaveProperty('user');
      expect(response.body.user.email).toBe('login@example.com');
      expect(response.body.user.role).toBe('USER');
      expect(response.body.user).not.toHaveProperty('passwordHash');
      expect(response.body).toHaveProperty('token');
    });

    test('should reject wrong password with 401', async () => {
      const response = await request(app)
        .post('/api/auth/login')
        .send({
          email: 'login@example.com',
          password: 'wrongpassword'
        })
        .expect(401);

      expect(response.body.error.code).toBe('UNAUTHORIZED');
      expect(response.body.error.message).toBe('Invalid credentials');
    });

    test('should reject unknown email with 401', async () => {
      const response = await request(app)
        .post('/api/auth/login')
        .send({
          email: 'unknown@example.com',
          password: 'password123'
        })
        .expect(401);

      expect(response.body.error.code).toBe('UNAUTHORIZED');
      expect(response.body.error.message).toBe('Invalid credentials');
    });

    test('should reject missing email with 400', async () => {
      const response = await request(app)
        .post('/api/auth/login')
        .send({
          password: 'password123'
        })
        .expect(400);

      expect(response.body.error.code).toBe('BAD_REQUEST');
    });

    test('should reject missing password with 400', async () => {
      const response = await request(app)
        .post('/api/auth/login')
        .send({
          email: 'login@example.com'
        })
        .expect(400);

      expect(response.body.error.code).toBe('BAD_REQUEST');
    });
  });
});