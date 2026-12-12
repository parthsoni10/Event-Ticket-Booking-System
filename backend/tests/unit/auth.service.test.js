const AuthService = require('../../src/modules/auth/auth.service');
const { ConflictError, UnauthorizedError } = require('../../src/errors/AppError');

// Mock user repository
const createMockUserRepository = () => ({
  users: new Map(),
  findByEmail: jest.fn(async function(email) {
    for (const user of this.users.values()) {
      if (user.email === email) return user;
    }
    return null;
  }),
  findById: jest.fn(async function(id) {
    return this.users.get(id) || null;
  }),
  create: jest.fn(async function(data) {
    const user = { id: `user-${Date.now()}`, ...data };
    this.users.set(user.id, user);
    return user;
  })
});

describe('AuthService', () => {
  let authService;
  let mockUserRepository;

  beforeEach(() => {
    mockUserRepository = createMockUserRepository();
    authService = new AuthService(mockUserRepository);
  });

  describe('register', () => {
    test('should register a new user and return token', async () => {
      const result = await authService.register({
        name: 'John Doe',
        email: 'john@example.com',
        password: 'password123'
      });

      expect(result).toHaveProperty('user');
      expect(result.user.name).toBe('John Doe');
      expect(result.user.email).toBe('john@example.com');
      expect(result.user.role).toBe('USER');
      expect(result.user).not.toHaveProperty('passwordHash');
      expect(result).toHaveProperty('token');
    });

    test('should hash password before storing', async () => {
      await authService.register({
        name: 'John Doe',
        email: 'john@example.com',
        password: 'password123'
      });

      const createdUser = mockUserRepository.users.values().next().value;
      expect(createdUser.passwordHash).not.toBe('password123');
      expect(createdUser.passwordHash.length).toBeGreaterThan(20);
    });

    test('should reject duplicate email with ConflictError', async () => {
      await authService.register({
        name: 'John Doe',
        email: 'john@example.com',
        password: 'password123'
      });

      await expect(
        authService.register({
          name: 'Jane Doe',
          email: 'john@example.com',
          password: 'password123'
        })
      ).rejects.toThrow(ConflictError);
    });

    test('should always create USER role, not ADMIN', async () => {
      const result = await authService.register({
        name: 'John Doe',
        email: 'john@example.com',
        password: 'password123'
      });

      expect(result.user.role).toBe('USER');
    });
  });

  describe('login', () => {
    beforeEach(async () => {
      await authService.register({
        name: 'John Doe',
        email: 'john@example.com',
        password: 'password123'
      });
    });

    test('should login successfully and return token', async () => {
      const result = await authService.login({
        email: 'john@example.com',
        password: 'password123'
      });

      expect(result).toHaveProperty('user');
      expect(result.user.email).toBe('john@example.com');
      expect(result.user.role).toBe('USER');
      expect(result.user).not.toHaveProperty('passwordHash');
      expect(result).toHaveProperty('token');
    });

    test('should reject wrong password with UnauthorizedError', async () => {
      await expect(
        authService.login({
          email: 'john@example.com',
          password: 'wrongpassword'
        })
      ).rejects.toThrow(UnauthorizedError);
    });

    test('should reject unknown email with UnauthorizedError', async () => {
      await expect(
        authService.login({
          email: 'unknown@example.com',
          password: 'password123'
        })
      ).rejects.toThrow(UnauthorizedError);
    });

    test('should return same error message for wrong password and unknown email', async () => {
      let wrongPasswordMessage;
      try {
        await authService.login({
          email: 'john@example.com',
          password: 'wrongpassword'
        });
      } catch (error) {
        wrongPasswordMessage = error.message;
      }
      
      let unknownEmailMessage;
      try {
        await authService.login({
          email: 'unknown@example.com',
          password: 'password123'
        });
      } catch (error) {
        unknownEmailMessage = error.message;
      }
      
      expect(wrongPasswordMessage).toBe(unknownEmailMessage);
    });
  });
});